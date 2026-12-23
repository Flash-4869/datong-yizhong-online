"""No private assets. Exercise detection and approval checks offline."""
import hashlib
from io import BytesIO
import json
import unittest
from zipfile import ZipFile

import cv2 as cv
import numpy as np

from measure_gate import measure, Uncertain
from measure_window import HERE
from studio import from_package


def fixture(occluded=False):
    rgb = np.full((400,800,3), 110, np.uint8)
    gold = (155,82,23)
    blue = (5,55,115)
    rgb[120:280,135:665] = gold
    rgb[145:255,160:640] = blue
    rgb[158:237,201:278] = gold
    rgb[161:235,310:381] = gold
    rgb[171:235,319:372] = blue
    rgb[176:183,332:361] = gold
    rgb[192:221,331:361] = gold
    rgb[200:213,340:352] = blue
    rgb[190:208,420:489] = gold
    rgb[179:217,521:592] = gold
    rgb[188:207,530:583] = blue
    rgb[159:239,551:561] = gold
    if occluded:
        rgb[:,505:605] = 122
    ok, payload = cv.imencode('.jpg', rgb[:,:,::-1])
    assert ok
    return payload.tobytes()


def package(**override):
    f = BytesIO()
    data = fixture()
    path = 'photos/gate/0001.jpg'
    item = dict(status='approved',place='gate',direction='front',path=path,
                sha256=hashlib.sha256(data).hexdigest())
    with ZipFile(f, 'w') as z:
        z.writestr('manifest.json', json.dumps(dict(schema=1,items=[{**item,**override}])))
        z.writestr(path, data)
    f.seek(0)
    return f


class Gate(unittest.TestCase):
    def test_paths_and_frame(self):
        obs = measure(from_package(package(), 1, 'gate'))
        self.assertEqual([len(g['paths']) for g in obs['glyphs']], [1,4,1,3])
        self.assertAlmostEqual(obs['span'][1], 110/160, delta=.025)
        self.assertAlmostEqual(obs['span'][0], 480/530, delta=.015)

    def test_unusable(self):
        for data in [fixture(True), (HERE.parent/'web/survey/library.jpg').read_bytes(),
                     (HERE.parent/'web/survey/front.jpg').read_bytes()]:
            with self.assertRaises(Uncertain):
                measure(data)

    def test_require_approved_frontal_gate(self):
        for kwargs in [dict(status='pending'), dict(direction='left'), dict(place='teaching'),
                       dict(sha256='0'*64), dict(path='../0001.jpg')]:
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                from_package(package(**kwargs), 1, 'gate')
        with self.assertRaises(ValueError):
            from_package(package(), 1)


if __name__ == '__main__':
    unittest.main()
