"""Spatial encounters select an exploration branch. All other rolls stay random."""
import json
import random
from scripts.engine import Game
from scripts.classes import PlayerDict, BOOK_CHOICES


class CampusRandom(random.Random):
    route = ()

    def randint(self, a, b):
        if self.route:
            assert (a, b) == (0, 1)
            roll, *self.route = self.route
            return roll
        return super().randint(a, b)


def turn(command):
    global game
    if command == 'reset':
        game = Game(CampusRandom())
        lines = game.start()[:1]
    elif command.startswith('talk:') and game.phase == 'exploration':
        rng = game.player.rng
        rng.route = (0, 0, 1) if command == 'talk:shelf' else (1,)
        try:
            lines = game.submit('e')
        finally:
            rng.route = ()
    else:
        lines = game.submit(command)
    p = game.player
    return json.dumps(dict(phase=game.phase, lines=lines, name=p.name,
        k=p.knowledge, maximum=p.knowledge_max, charges=p.special_charges,
        books=p.books, special=p.specialname, enemy=p.enemy and p.enemy.name,
        hp=p.enemy and p.enemy.knowledge, heroes=list(PlayerDict.values()),
        titles=[b[1] for b in BOOK_CHOICES.values()]))
