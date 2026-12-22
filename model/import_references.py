"""在 Blender 4.3+ 的工程副本中按拍摄地点挂载已审核的参考图。"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

import bpy


PLACES = "gate teaching badge corridor courtyard track court field overview library bike hall boshi tennis pavilion canteen dorm-south dorm-north".split()
MIB = 1024 * 1024


def read_entry(archive, name, max_length):
    info = archive.getinfo(name)
    if not 0 < info.file_size <= max_length:
        raise ValueError(f"附件大小异常 {name}")
    return archive.read(info)


def dimensions(data):
    """在送入解码器前检查 JPEG 帧头的像素上限。"""
    if not data.startswith(b"\xff\xd8") or not data.endswith(b"\xff\xd9"):
        raise ValueError("图片格式错误")
    offset = 2
    while offset + 7 < len(data) and data[offset] == 255:
        while offset < len(data) and data[offset] == 255:
            offset += 1
        if offset + 7 >= len(data):
            break
        marker = data[offset]
        if marker in (0xC0, 0xC1, 0xC2):
            h = int.from_bytes(data[offset+4:offset+6], "big")
            w = int.from_bytes(data[offset+6:offset+8], "big")
            if 0 < w <= 4096 and 0 < h <= 4096 and w*h <= 10_000_000:
                return w, h
            break
        length = int.from_bytes(data[offset+1:offset+3], "big")
        if length < 2 or marker in (0xDA, 0xD9):
            break
        offset += length + 1
    raise ValueError("JPEG 尺寸或帧头异常")


def reference(collection, row, image, n):
    name = f"参考 {n:03d} · {row['place']} · {row.get('year') or '待考'}"
    image.name = name + ".jpg"
    image.pack()
    if not image.packed_file:
        raise RuntimeError("参考图打包失败")
    image.filepath_raw = "//" + row["path"]
    sheet = row.get("calibration") or {}
    # The candidate camera is an initial view, not a calibrated real lens.
    pose = sheet.get("modelPose") or row.get("pose")
    if pose is not None:
        x, y, z, yaw, pitch, fov = (float(pose[k]) for k in ("x","y","z","yaw","pitch","fov"))
        if not all(math.isfinite(a) and abs(a) < 100000 for a in (x,y,z,yaw,pitch)) or not 1 < fov < 179:
            raise ValueError("参考视角范围错误")
        camera = bpy.data.cameras.new(name)
        camera.sensor_fit = "VERTICAL"
        camera.lens = camera.sensor_height / (2 * math.tan(math.radians(fov) / 2))
        camera.clip_end = 3000
        camera.show_background_images = True
        bg = camera.background_images.new()
        bg.image = image
        bg.frame_method = "FIT"
        bg.display_depth = "FRONT"
        bg.alpha = 0.45
        obj = bpy.data.objects.new(name, camera)
        obj.location = (x, -z, y)
        # 朝北为零，向东为正。机位来自浏览器，仅用作联调起点。
        obj.rotation_euler = (math.pi/2 + pitch, 0, -yaw)
    else:
        obj = bpy.data.objects.new(name + " · 待定位", None)
        obj.empty_display_type = "IMAGE"
        obj.data = image
        obj.empty_display_size = 3
        obj.rotation_euler.x = math.pi/2
        obj.location = (4 * n, 0, -1200)
    collection.objects.link(obj)
    obj.hide_render = True
    if sheet:
        obj["photo_alignment"] = json.dumps(sheet, ensure_ascii=False)[:8000]
        obj["photo_checks"] = " / ".join(m["text"] for m in sheet["issues"])[:1024]
    for key in ("id", "place", "year", "direction", "sha256", "note", "reviewNote", "status"):
        obj["photo_" + key] = str(row.get(key) or "")[:1024]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--place", choices=PLACES)
    parser.add_argument("--limit", type=int, default=20)
    parser.add_argument("--offset", type=int, default=0)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    out = args.output.absolute()
    if out.suffix.lower() != ".blend" or os.path.lexists(out):
        raise ValueError("请指定一个此前不存在的 .blend 文件")
    if not 1 <= args.limit <= 50 or args.offset < 0:
        raise ValueError("--limit 取值应为 1 至 50，--offset 应为非负数")
    with ZipFile(args.archive) as archive, TemporaryDirectory(dir=out.parent) as d:
        if len(set(archive.namelist())) != len(archive.namelist()):
            raise ValueError("压缩包中有重名文件")
        manifest = json.loads(read_entry(archive, "manifest.json", 8*MIB))
        if manifest["schema"] != 1 or not isinstance(manifest["items"], list):
            raise ValueError("参考包版本或结构不匹配")
        rows = [r for r in manifest["items"] if not args.place or r["place"] == args.place]
        selected = rows[args.offset:args.offset+args.limit]
        if not selected:
            raise ValueError("没有符合条件的参考图")
        col = bpy.data.collections.new("照片校对")
        col.hide_render = True
        bpy.context.scene.collection.children.link(col)
        for n, row in enumerate(selected, args.offset + 1):
            if row.get("status") not in ("approved", "published", "used"):
                raise ValueError("不能导入未审核的照片")
            place, path = row["place"], row["path"]
            if place not in PLACES or not re.fullmatch(rf"photos/{place}/[0-9]+\.jpg", path):
                raise ValueError("无效的照片路径")
            data = read_entry(archive, path, 3*MIB)
            if hashlib.sha256(data).hexdigest() != row["sha256"]:
                raise ValueError("校验失败 " + path)
            if dimensions(data) != (row["width"], row["height"]):
                raise ValueError("图片尺寸与记录不符 " + path)
            # 不解压外部提供的路径。仅将校验过的图片以本地序号写入私有临时目录。
            tmp = Path(d) / f"{n}.jpg"
            tmp.write_bytes(data)
            img = bpy.data.images.load(str(tmp), check_existing=False)
            if tuple(img.size) != (row["width"], row["height"]):
                raise ValueError("图片无法解码 " + path)
            reference(col, row, img, n)
        tmp_scene = Path(d) / "review.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(tmp_scene), copy=True, relative_remap=False, compress=True)
        # 同一文件系统内新建硬链接，目标已存在时由操作系统拒绝覆盖。
        os.link(tmp_scene, out)
        print(f"已导入第 {args.offset+1} 至 {args.offset+len(selected)} 张，共 {len(rows)} 张。保存为 {out}")


if __name__ == "__main__":
    main()
