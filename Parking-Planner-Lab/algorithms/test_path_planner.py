import math
import unittest
from path_planner import astar


class PlannerTests(unittest.TestCase):
    def test_diagonal_cannot_cross_blocked_corner(self):
        self.assertEqual(astar(2, 2, (0, 0), (1, 1), {(1, 0), (0, 1)}), [])

    def test_invalid_endpoints(self):
        for start, goal, obstacles in [((-1, 0), (2, 2), set()), ((0, 0), (3, 2), set()), ((0, 0), (2, 2), {(0, 0)}), ((0, 0), (2, 2), {(2, 2)})]:
            self.assertEqual(astar(3, 3, start, goal, obstacles), [])

    def test_free_map_has_shortest_diagonal_path(self):
        path = astar(5, 5, (0, 0), (4, 4), set())
        self.assertAlmostEqual(sum(math.dist(a, b) for a, b in zip(path, path[1:])), 4 * math.sqrt(2))

    def test_detour_avoids_corner(self):
        blocked = {(1, 0)}
        path = astar(3, 3, (0, 0), (2, 0), blocked)
        self.assertEqual(path[1], (0, 1))
        self.assertTrue(all(p not in blocked for p in path))


if __name__ == '__main__':
    unittest.main()
