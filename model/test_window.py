"""Reproducible offline detector checks. Uses arrays and project-owned renders."""
import unittest
import numpy as np
from measure_window import HERE, measure, measure_grid, Uncertain


class Measurement(unittest.TestCase):
    def test_distinct_grid(self):
        for count,dark in [(15,[1,7]),(17,[4,10,14]),(18,[3,7,12,16])]:
            with self.subTest(count=count):
                rgb=np.full((60,count*18,3),135,np.uint8)
                for i in dark:rgb[48:,(i-1)*18:i*18]=55
                rgb[:,::18]=35
                rgb[[13,47]]=30
                result=measure_grid(rgb)
                self.assertEqual(result['columns'],count)
                self.assertEqual(result['dark'],dark)
                self.assertEqual(len(result['cuts']),2)

    def test_baseline(self):
        base=measure((HERE.parent/'web/survey/front.jpg').read_bytes())
        self.assertEqual(base['columns'],18)
        self.assertEqual(base['dark'],[6,14])
        self.assertEqual(len(base['cuts']),3)

    def test_refuse(self):
        for place in ('gate','library'):
            with self.assertRaises(Uncertain):
                measure((HERE.parent/('web/survey/'+place+'.jpg')).read_bytes())
        with self.assertRaises(Uncertain):
            measure_grid(np.full((44,320,3),120,np.uint8))


if __name__=='__main__':unittest.main()
