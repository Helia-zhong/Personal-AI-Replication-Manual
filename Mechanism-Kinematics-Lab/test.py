import math
import unittest
from kinematics import classify, solve_pose

class KinematicsTests(unittest.TestCase):
    def test_non_grashof_can_assemble(self):
        info=classify([100,100,100,150])
        self.assertTrue(info['assemblable']);self.assertFalse(info['grashof']);self.assertFalse(info['full_rotation'])
    def test_shortest_coupler_does_not_make_input_a_crank(self):
        info=classify([100,90,30,100])
        self.assertTrue(info['assemblable']);self.assertTrue(info['grashof']);self.assertFalse(info['full_rotation'])
    def test_default_rotates_and_closes(self):
        lengths=[200,60,180,150]
        self.assertTrue(classify(lengths)['full_rotation'])
        for degree in range(360):
            for branch in [-1,1]:
                pose=solve_pose(lengths,math.radians(degree),branch)
                self.assertIsNotNone(pose);self.assertLess(pose['closure_error'],1e-9)
                self.assertTrue(0<=pose['gamma']<=90)
    def test_impossible_and_singular_poses_have_no_fake_solution(self):
        self.assertIsNone(solve_pose([100,90,30,100],math.pi))
        self.assertIsNone(solve_pose([100,100,100,100],0))
        self.assertFalse(classify([300,20,50,50])['assemblable'])
    def test_invalid_lengths(self):
        for lengths in [[0,20,30,40],[math.nan,20,30,40]]:
            with self.assertRaises(ValueError): classify(lengths)

if __name__=='__main__': unittest.main()
