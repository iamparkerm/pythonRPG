from bridge import turn
import unittest
import json


class CampusTest(unittest.TestCase):
    def test_route(self):
        for n in range(1, 6):
            hero = json.loads(turn('reset'))['heroes'][n-1]
            self.assertEqual(json.loads(turn(str(n)))['special'], hero[1])
            self.assertEqual(json.loads(turn('talk:shelf'))['phase'], 'book_selection')
            turn('2')
            self.assertEqual(json.loads(turn('r'))['books'], 1)
            self.assertEqual(json.loads(turn('talk:student'))['phase'], 'combat')
            self.assertEqual(json.loads(turn('u'))['k'], 9)
