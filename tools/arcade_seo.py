#!/usr/bin/env python3
"""Stamp crawlable game notes, an h1, and JSON-LD onto the public arcade pages.

    python3 tools/arcade_seo.py

Writes into /arcade/<game>/index.html, /arcade/index.html and /play/index.html.
Safe to re-run: existing np-gameinfo / np-arcade-seo blocks are replaced.
Does not change gameplay scripts.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://thenostalgiapro.com"
ORG = {"@type": "Organization", "name": "The Nostalgia Pro", "url": SITE + "/"}

GAMES = [
    {
        "slug": "shelf-links",
        "name": "Shelf Links",
        "h1": "Shelf Links — Free 3D Browser Mini Golf Game",
        "genre": "Mini golf",
        "related": ["mini-golf-classic", "tape-pin-lanes", "fourth-and-collect"],
        "body": (
            "Shelf Links is a free nine-hole mini golf game you can play in the browser. "
            "The course is built out of game boxes, shelves and tape decks, so every hole feels like a trip through a collector's room. "
            "You drag back from anywhere on the screen, then let go to putt. A longer drag hits the ball harder, and the angle of the drag aims the shot. "
            "On a keyboard, the arrow keys aim, holding Space charges the putt, and releasing Space sends the ball. "
            "Low score wins, the same way a real mini golf card works. "
            "The holes sit in real 3D, with banks, ramps and tight gaps between the plastic cases. "
            "High scores and trophies stay on this device. There are no ads and no login. "
            "If you like the nine-hole round, Mini Golf Classic is the longer 18-hole course in the same arcade. "
            "Tape Pin Lanes and Fourth and Collect are nearby if you want another sports game after the last putt drops."
        ),
    },
    {
        "slug": "bargain-bin-buckets",
        "name": "Bargain Bin Buckets",
        "h1": "Bargain Bin Buckets — Free 3D Browser Arcade Basketball Game",
        "genre": "Arcade basketball",
        "related": ["clutch-ball-4000", "bleacher-carts", "ticket-roll-alley"],
        "body": (
            "Bargain Bin Buckets is a free 60-second arcade basketball game in the browser. "
            "You get a rack of balls and a hoop that keeps backing up, so every make asks for a longer shot than the last. "
            "Swipe up to shoot: a longer swipe adds power, and the angle of the swipe aims the ball. "
            "On a keyboard, left and right aim, holding Space charges power, and releasing Space shoots. "
            "Hit three in a row to catch fire. Make twenty and a bonus round opens. "
            "The court is drawn in real 3D, with the hoop sliding farther down the floor as the clock runs. "
            "The run ends when the sixty seconds are gone, and your best score stays on this device. "
            "No ads, no login, no quarters. "
            "Clutch Ball 4000 is the other neon hoops game in the arcade if you want a meter instead of a swipe. "
            "Bleacher Carts and Ticket Roll Alley are close by for another short sports or boardwalk round."
        ),
    },
    {
        "slug": "bleacher-carts",
        "name": "Bleacher Carts",
        "h1": "Bleacher Carts — Free 3D Browser Home Run Derby Game",
        "genre": "Home run derby",
        "related": ["fourth-and-collect", "bargain-bin-buckets", "rink-rat-shootout"],
        "body": (
            "Bleacher Carts is a free home run derby you can play in the browser. "
            "You get twenty pitches. Only home runs count, and the distance of each cart you send out is the score. "
            "Tap anywhere to swing. An early swing pulls the ball, a late swing goes the other way, and a swing right on time sends it straight. "
            "On a keyboard, Space swings, and left and right shift your stance before the pitch arrives. "
            "The park is drawn in real 3D, with the cheap seats waiting past the wall. "
            "Timing is the whole game: mash too soon and the cart dies in the gap, wait too long and it slices foul. "
            "Your best distance stays on this device. There are no ads and no login. "
            "Fourth and Collect is the other timing sports game if you want to kick instead of swing. "
            "Bargain Bin Buckets and Rink Rat Shootout sit nearby on the arcade shelf for another short sports round."
        ),
    },
    {
        "slug": "tape-pin-lanes",
        "name": "Tape Pin Lanes",
        "h1": "Tape Pin Lanes — Free 3D Browser Bowling Game",
        "genre": "Ten-pin bowling",
        "related": ["ticket-roll-alley", "shelf-links", "pawn-shop-pool"],
        "body": (
            "Tape Pin Lanes is a free ten-pin bowling game in the browser. "
            "You bowl ten fast frames, and every pin wears a VHS tape label instead of a painted stripe. "
            "Drag sideways to line up, then flick up to roll. A flick a little left or right hooks the ball. "
            "On a keyboard, left and right move, up and down set the hook, holding Space charges power, and releasing Space rolls. "
            "The lane is drawn in real 3D, so you can read the boards and watch the tapes scatter. "
            "Strikes and spares score the usual way, and your best series stays on this device. "
            "No ads, no login. "
            "Ticket Roll Alley is the other rolling game if you want a boardwalk ramp instead of a full lane. "
            "Shelf Links and Pawn Shop Pool are nearby when you want another aim-and-release sports game after the tenth frame."
        ),
    },
    {
        "slug": "ticket-roll-alley",
        "name": "Ticket Roll Alley",
        "h1": "Ticket Roll Alley — Free 3D Browser Ball Roll Game",
        "genre": "Boardwalk ball roll",
        "related": ["tape-pin-lanes", "bargain-bin-buckets", "marble-drop"],
        "body": (
            "Ticket Roll Alley is a free boardwalk ball-roll game you can play in the browser. "
            "You get nine balls, one ramp, and the 100-point cup waiting in the corner. "
            "Flick up to roll: a longer flick rolls harder, and the angle of the flick aims the ball. "
            "On a keyboard, left and right aim, holding Space charges power, and releasing Space rolls. "
            "The alley is drawn in real 3D, with the ramp, the cups and the rails sitting under the lights. "
            "The first three games are a warmup. After that a bumper comes into play, so later balls need a cleaner line. "
            "Your best ticket total stays on this device. There are no ads and no login. "
            "Tape Pin Lanes is the full bowling lane if you want ten frames after the alley. "
            "Bargain Bin Buckets and Marble Drop are close by for another short aim-and-shoot round."
        ),
    },
    {
        "slug": "pawn-shop-pool",
        "name": "Pawn Shop Pool",
        "h1": "Pawn Shop Pool — Free 3D Browser Billiards Game",
        "genre": "Billiards speed rack",
        "related": ["pool-hall-hustle", "shelf-links", "tape-pin-lanes"],
        "body": (
            "Pawn Shop Pool is a free billiards speed rack you can play in the browser. "
            "You have to clear three racks in the back room before the shop closes. "
            "Drag back from anywhere to aim and set power, then let go to shoot. "
            "Tap GUIDE at the top to turn the aim line on or off. "
            "On a keyboard, left and right aim, up and down fine-tune, holding Space charges power, releasing Space shoots, and G toggles the guide. "
            "The table is drawn in real 3D, with the balls, cushions and pockets sitting under the shop lights. "
            "The clock is the pressure: sink the rack, rack the next one, and beat closing time. "
            "Your best time stays on this device. No ads, no login. "
            "Pool Hall Hustle is the other pool game if you want a match against Velvet Rhett instead of a speed clear. "
            "Shelf Links and Tape Pin Lanes are nearby for another aim-and-release sports game."
        ),
    },
    {
        "slug": "rink-rat-shootout",
        "name": "Rink Rat Shootout",
        "h1": "Rink Rat Shootout — Free 3D Browser Hockey Shootout Game",
        "genre": "Hockey shootout",
        "related": ["table-rink-rumble", "bleacher-carts", "fourth-and-collect"],
        "body": (
            "Rink Rat Shootout is a free hockey shootout you can play in the browser. "
            "You face The Shelf Guardian for three 30-second periods. "
            "Slide sideways to move, then flick up at the net. The angle of the flick aims the shot, and a longer flick sends it higher. "
            "On a keyboard, left and right skate and aim to that side, up and down aim high or low, and Space shoots. "
            "The rink is drawn in real 3D, with the crease, the net and the goalie reading every fake. "
            "The Shelf Guardian has seen every trick, so a lazy shot gets swallowed and a well-placed flick finds the corner. "
            "Your best score stays on this device. There are no ads and no login. "
            "Table Rink Rumble is the other rink game if you want air hockey instead of a shootout. "
            "Bleacher Carts and Fourth and Collect sit nearby for another short sports timing game."
        ),
    },
    {
        "slug": "fourth-and-collect",
        "name": "Fourth and Collect",
        "h1": "Fourth and Collect — Free 3D Browser Field Goal Game",
        "genre": "Field goal kicking",
        "related": ["bleacher-carts", "bargain-bin-buckets", "rink-rat-shootout"],
        "body": (
            "Fourth and Collect is a free field goal kicking game in the browser. "
            "You split the uprights from farther and farther back, and the wind flag tells you which way the ball will drift. "
            "Swipe up through the ball: a longer swipe kicks harder, and the angle of the swipe aims the kick. "
            "On a keyboard, left and right aim, holding Space charges power, and releasing Space kicks. "
            "The field is drawn in real 3D, with the posts shrinking as the line of scrimmage walks backward. "
            "Miss the window and the run ends. Make it and the next kick starts even farther out. "
            "Your best distance stays on this device. No ads, no login. "
            "Watch the flag before you swipe, because a clean swing into the wind still dies short. "
            "Bleacher Carts is the other timing sports game if you would rather swing than kick. "
            "Bargain Bin Buckets and Rink Rat Shootout are close by for another short sports round."
        ),
    },
    {
        "slug": "powder-day-haul",
        "name": "Powder Day Haul",
        "h1": "Powder Day Haul — Free 3D Browser Snowboarding Game",
        "genre": "Downhill snowboarding",
        "related": ["monster-truck-rally", "shift-racing", "mall-santa-dash"],
        "body": (
            "Powder Day Haul is a free downhill snowboarding game you can play in the browser. "
            "You carve down Mount Backlog and grab the loose discs before you reach the bottom. "
            "On a phone, slide your finger left or right and the rider follows it. "
            "Hit a ramp, then hold anywhere in the air to spin. Let go and the board finishes the turn. "
            "On a keyboard, left and right or A and D carve, Up or W slows you down, and holding Space in the air spins. "
            "A mouse works too: the rider follows the cursor, and click-and-hold in the air starts a spin. "
            "The mountain is drawn in real 3D, with trees, ramps and discs scattered down the fall line. "
            "Your best haul stays on this device. There are no ads and no login. "
            "Monster Truck Rally and Shift Racing are nearby if you want another vehicle run after the last disc. "
            "Mall Santa Dash is the other dash game when you want a mall instead of a mountain."
        ),
    },
    {
        "slug": "table-rink-rumble",
        "name": "Table Rink Rumble",
        "h1": "Table Rink Rumble — Free 3D Browser Air Hockey Game",
        "genre": "Air hockey",
        "related": ["rink-rat-shootout", "pawn-shop-pool", "battle-karts"],
        "body": (
            "Table Rink Rumble is a free air hockey game you can play in the browser. "
            "First to 7 on the rec room table wins, and the next collector sits down after you beat the last one. "
            "Drag anywhere, even below the table, and your paddle moves with your finger. "
            "On a keyboard, the arrow keys move the paddle. A mouse works by simply moving it. "
            "The table is drawn in real 3D, with the puck, the rails and the goal slots sitting under the rec room lights. "
            "The CPU plays dirty: odd bounces, sudden stalls, and a collector who will not give you a clean lane. "
            "Your win streak stays on this device. No ads, no login. "
            "Rink Rat Shootout is the other rink game if you want a hockey shootout instead of air hockey. "
            "Pawn Shop Pool and Battle Karts are nearby when you want another head-to-head or table game after the seventh goal."
        ),
    },
    {
        "slug": "creature-feature-ko",
        "name": "Creature Feature KO",
        "h1": "Creature Feature KO — Free 3D Browser Halloween Boss Rush Game",
        "genre": "Halloween boss rush",
        "related": ["vector-siege", "flea-fortress-flyby", "paintball-blitz"],
        "body": (
            "Creature Feature KO is a free Halloween boss rush you can play in the browser. "
            "It is the late show, and seven monsters are climbing out of the TV. "
            "Slide left and right. You throw candy corn straight ahead automatically, so lining up with the monster is how you hit it. "
            "Slide away from its attacks. When the monster glows OPEN, every hit is a CRIT. "
            "You start with five candy bars of health. Drag or move the mouse anywhere, or use the left and right arrows or A and D. "
            "The fights are drawn in real 3D, with each monster bringing its own tells and openings. "
            "Your best score stays on this device. There are no ads and no login. "
            "This is a seasonal cabinet, so it sits with the other holiday games on the arcade shelf. "
            "Vector Siege and Flea Fortress Flyby are nearby if you want another action game after the last monster falls. "
            "Paintball Blitz is close by for another dodge-and-shoot round."
        ),
    },
    {
        "slug": "battle-karts",
        "name": "Battle Karts",
        "h1": "Battle Karts — Free 3D Browser Kart Racing Game",
        "genre": "Kart racing",
        "related": ["shift-racing", "monster-truck-rally", "table-rink-rumble"],
        "body": (
            "Battle Karts is a free 3D kart racing game you can play in the browser. "
            "Six karts line up for three laps on one of three tracks, and prize cubes on the road are full of trouble. "
            "Grab a cube for a Pinball, a Tape Tangle, a Turbo or a Bubble Shield. "
            "Hold a drift through the bends and let go for a mini-turbo. Wait until the sparks turn orange for the stronger boost. "
            "On a phone, steer on the left pad and use GAS, DRIFT, BRAKE and ITEM on the right. "
            "On a keyboard, up or W is gas, down or S is brake, left and right or A and D steer, Shift drifts, and Space uses the item. Hold down to throw it behind you. "
            "Left and right also pick the track on the title card. "
            "The race is drawn in real 3D. Your best score stays on this device. No ads, no login. "
            "Shift Racing and Monster Truck Rally are nearby if you want another driving game after the checkered flag."
        ),
    },
    {
        "slug": "shift-racing",
        "name": "Shift Racing",
        "h1": "Shift Racing — Free 3D Browser Street Racing Game",
        "genre": "Street racing",
        "related": ["battle-karts", "monster-truck-rally", "powder-day-haul"],
        "body": (
            "Shift Racing is a free 3D street racing game in the browser. "
            "Every gear shift counts. Hold the gas and shift up when the needle hits the green: a perfect shift kicks you forward, an early or late shift costs you, and the redline cuts your power. "
            "You can run 3 laps against 5 drivers, or a quarter mile drag. "
            "On a keyboard, arrows or WASD steer, gas and brake. E, Space or Shift shifts up, Q or Ctrl shifts down, and 1 to 4 picks an event. "
            "On a phone, the on-screen controls cover gas, brake, steer and shift. "
            "The circuits are drawn in real 3D, with the tach, the pack and the strip all reading off the same needle. "
            "Your best score stays on this device. There are no ads and no login. "
            "Battle Karts is the other racer if you want prize cubes and drifts instead of a gearbox. "
            "Monster Truck Rally and Powder Day Haul sit nearby for another vehicle run after the last lap."
        ),
    },
    {
        "slug": "marble-drop",
        "name": "Marble Drop",
        "h1": "Marble Drop — Free Browser Marble Matching Puzzle Game",
        "genre": "Marble matcher",
        "related": ["gem-shop", "circuit-box", "vector-siege"],
        "body": (
            "Marble Drop is a free marble matching puzzle you can play in the browser. "
            "Grandpa's jar of giant marbles spilled, and they are rolling toward every drain in town. "
            "Help Kit pop them: tap to aim and shoot, and match 3 or more of a color before the chain reaches the drain. "
            "On a keyboard, left and right aim, Space shoots, and Down or X swaps the next marble. "
            "A mouse can point and click to shoot, and a right click swaps. "
            "The chain keeps feeding forward, so a slow shot lets the line creep closer to the drain. "
            "Clear colors, set off bigger pops, and keep Kit ahead of the spill. "
            "Your best score stays on this device. No ads, no login. "
            "Gem Shop is the other matching puzzle if you want a match-three board instead of a marble chain. "
            "Circuit Box and Vector Siege are nearby for another puzzle cabinet after the last marble pops."
        ),
    },
    {
        "slug": "pinball-rings",
        "name": "Pinball Rings",
        "h1": "Pinball Rings — Free 3D Browser Pinball Game",
        "genre": "Pinball",
        "related": ["ticket-roll-alley", "marble-drop", "circuit-box"],
        "body": (
            "Pinball Rings is a free 3D pinball game you can play in the browser. "
            "The table is built for collecting rings, with flippers, ramps and a vault that opens Ring Rush multiball. "
            "Tap the left or right side of the screen to flip. Drag down on the right side to pull the plunger, then let go to launch. "
            "On a keyboard, left and right arrows, A and D, or Shift flip. Hold Space or Down to pull the plunger, and release to launch. "
            "Run the missions, lock two balls in the vault, and keep the ball alive through the ramps. "
            "The table is drawn in real 3D, so you can read the lanes, the rings and the vault lights. "
            "Your best score stays on this device. There are no ads and no login. "
            "Ticket Roll Alley is nearby if you want another ball-and-ramp game after the last ball drains. "
            "Marble Drop and Circuit Box sit close by for a puzzle break between tables."
        ),
    },
    {
        "slug": "circuit-box",
        "name": "Circuit Box",
        "h1": "Circuit Box — Free 3D Browser Wiring Puzzle Game",
        "genre": "Wiring puzzle",
        "related": ["gem-shop", "marble-drop", "vector-siege"],
        "body": (
            "Circuit Box is a free wiring puzzle you can play in the browser. "
            "It is a snap-together electronics kit drawn in real 3D. "
            "Drag parts from the tray onto the board, then hit POWER. Light up every gadget, and never the alarm clock. "
            "On a keyboard, arrows move, 1 to 9 pick a part, Space places or turns, Backspace takes a piece back, Enter is POWER, and L opens the levels. "
            "Each board asks for a clean path: the gadgets need current, and the alarm clock must stay dark. "
            "A wrong snap still looks tidy until you hit POWER, so read the traces before you lock a part in. "
            "Your best score stays on this device. No ads, no login. "
            "Gem Shop and Marble Drop are the other puzzle cabinets if you want matching instead of wires. "
            "Vector Siege is nearby when you want a tower defense board after the last gadget lights up."
        ),
    },
    {
        "slug": "clutch-ball-4000",
        "name": "Clutch Ball 4000",
        "h1": "Clutch Ball 4000 — Free 3D Browser Arcade Basketball Game",
        "genre": "Arcade basketball",
        "related": ["bargain-bin-buckets", "bleacher-carts", "fourth-and-collect"],
        "body": (
            "Clutch Ball 4000 is a free neon arcade basketball game in the browser. "
            "You get sixty seconds of hoops. Hold anywhere to charge the meter, and let go in the green to shoot. "
            "Once the hoop starts sliding, drag sideways while you hold to lead it. "
            "On a keyboard, hold Space to charge, release to shoot, use left and right to lead the hoop, and Down to re-center. "
            "The court is drawn in real 3D, with the neon hoop moving as the clock runs down. "
            "Chain makes to build a combo, and beat the horn before the sixty seconds expire. "
            "Your best score stays on this device. There are no ads and no login. "
            "Bargain Bin Buckets is the other hoops game if you want a swipe shot and a hoop that keeps backing up. "
            "Bleacher Carts and Fourth and Collect are nearby for another short sports timing game after the horn."
        ),
    },
    {
        "slug": "flea-fortress-flyby",
        "name": "Flea Fortress Flyby",
        "h1": "Flea Fortress Flyby — Free 3D Browser Space Shooter Game",
        "genre": "Space shooter",
        "related": ["vector-siege", "paintball-blitz", "creature-feature-ko"],
        "body": (
            "Flea Fortress Flyby is a free space shooter you can play in the browser. "
            "A swap meet the size of a moon is floating by. Fly the Bargain Hunter through it. "
            "Climb over box walls, slip under force fields, shoot price gun turrets, and blast fuel tanks to top off. "
            "The Haggletron waits at the far end. "
            "On a phone, the left thumb steers: up climbs, down dives, and the right thumb holds FIRE. "
            "On a keyboard, arrows or WASD steer and climb, and Space or J fires. "
            "The fortress is drawn in real 3D, with the ship weaving through boxes, fields and turrets. "
            "Fuel is the clock: miss the tanks and the run dies short of the Haggletron. "
            "Your best score stays on this device. No ads, no login. "
            "Vector Siege and Paintball Blitz are nearby if you want another shooter after the flyby."
        ),
    },
    {
        "slug": "gem-shop",
        "name": "Gem Shop",
        "h1": "Gem Shop — Free 3D Browser Match-Three Puzzle Game",
        "genre": "Match three",
        "related": ["marble-drop", "circuit-box", "vector-siege"],
        "body": (
            "Gem Shop is a free match-three puzzle you can play in the browser. "
            "Swipe a gem into its neighbor, or tap one gem and then the other, to line up three or more. "
            "Clear each level's goal, then spend your coins building up the shop. "
            "On a keyboard, arrows move, Space picks a gem, and then an arrow swaps it. "
            "The board is drawn in real 3D, with the gems sitting in the case and the shop growing as you spend. "
            "A level ends when the goal is met. Coins from the clears buy the next shop upgrade, so a tidy match also funds the room. "
            "Your progress and best score stay on this device. There are no ads and no login. "
            "Marble Drop is the other matching game if you want a rolling chain instead of a gem board. "
            "Circuit Box and Vector Siege are nearby for another puzzle cabinet after the shop is built up."
        ),
    },
    {
        "slug": "mini-golf-classic",
        "name": "Mini Golf Classic",
        "h1": "Mini Golf Classic — Free 3D Browser Mini Golf Game",
        "genre": "Mini golf",
        "related": ["shelf-links", "tape-pin-lanes", "fourth-and-collect"],
        "body": (
            "Mini Golf Classic is a free 18-hole miniature golf game in the browser. "
            "The course has windmills, ramps, a loop-de-loop, tubes, a volcano and a castle moat. "
            "Drag back from anywhere and let go to putt. Low score wins. "
            "You can play the front nine, the back nine, or all 18. "
            "On a keyboard, arrows aim, holding Space charges the putt, and releasing Space sends the ball. "
            "The holes are drawn in real 3D, so you can read the slopes, the tunnels and the moving hazards. "
            "A wild putt can still drop if the bank is kind, but the card rewards a quiet line. "
            "Your best round stays on this device. No ads, no login. "
            "Shelf Links is the shorter nine-hole course built out of game boxes and shelves. "
            "Tape Pin Lanes and Fourth and Collect are nearby for another sports round after the last putt."
        ),
    },
    {
        "slug": "monster-truck-rally",
        "name": "Monster Truck Rally",
        "h1": "Monster Truck Rally — Free 3D Browser Monster Truck Game",
        "genre": "Monster trucks",
        "related": ["shift-racing", "battle-karts", "powder-day-haul"],
        "body": (
            "Monster Truck Rally is a free monster truck game you can play in the browser. "
            "There are eight courses of dirt, ramps and junk cars. "
            "Hold GAS, lean in the air to land on all four wheels, and crush every car you can before the clock runs out. "
            "On a keyboard, up or W is gas, down or S is brake and reverse, and left and right or A and D lean. "
            "On a phone, the on-screen GAS and lean controls do the same job. "
            "The courses are drawn in real 3D, with dirt mounds, ramps and rows of junk waiting to be flattened. "
            "A clean landing keeps your speed. A roof landing costs the clock. "
            "Your best score stays on this device. There are no ads and no login. "
            "Shift Racing and Battle Karts are nearby if you want another driving game after the last car. "
            "Powder Day Haul is close by for another downhill vehicle run."
        ),
    },
    {
        "slug": "paintball-blitz",
        "name": "Paintball Blitz",
        "h1": "Paintball Blitz — Free 3D Browser Paintball Game",
        "genre": "Paintball",
        "related": ["flea-fortress-flyby", "creature-feature-ko", "table-rink-rumble"],
        "body": (
            "Paintball Blitz is a free paintball game in the browser. "
            "The orange squad has your flag. Work up the field from cover to cover, tag them with paint, grab your flag and run it back to your base before the clock runs out. "
            "There are four arenas, each one tougher than the last. "
            "On a keyboard, WASD moves, the mouse or left and right aims, click or Space fires, Shift ducks, and Q reloads. "
            "On a phone, the stick sits on the left, you drag to aim, and FIRE sits on the right. "
            "The arenas are drawn in real 3D, with cover, lanes and a flag that only counts if you bring it home. "
            "Your best score stays on this device. No ads, no login. There is no online play: the other squad is on this screen. "
            "Flea Fortress Flyby and Creature Feature KO are nearby if you want another action game after the flag is back."
        ),
    },
    {
        "slug": "pool-hall-hustle",
        "name": "Pool Hall Hustle",
        "h1": "Pool Hall Hustle — Free 3D Browser Pool Game",
        "genre": "Pool",
        "related": ["pawn-shop-pool", "table-rink-rumble", "shelf-links"],
        "body": (
            "Pool Hall Hustle is a free 3D pool game you can play in the browser. "
            "You play Velvet Rhett, the house hustler. Drag to aim or tap a ball, set spin on the cue ball, then pull the power meter down and let go. "
            "On a keyboard, left and right aim, Shift aims fine, W A S D set spin, C centers the spin, holding Space charges power, releasing Space shoots, and V switches view. "
            "The table is drawn in real 3D, so you can walk the angle, read the spin and watch the cue ball follow. "
            "Velvet Rhett does not gift you a cheap rack. Plan the leave, not just the make. "
            "Your best score stays on this device. There are no ads and no login. There is no online play. "
            "Pawn Shop Pool is the other billiards game if you want a speed rack against the clock. "
            "Table Rink Rumble and Shelf Links are nearby for another table or aim-and-release game."
        ),
    },
    {
        "slug": "vector-siege",
        "name": "Vector Siege",
        "h1": "Vector Siege — Free Browser Tower Defense Game",
        "genre": "Tower defense",
        "related": ["circuit-box", "gem-shop", "flea-fortress-flyby"],
        "body": (
            "Vector Siege is a free tower defense game in the browser. "
            "Thirty waves of vector raiders are marching on your master tape. "
            "Pick a tower in the dock, tap a glowing square, and tap again to build. Tap a tower to upgrade or sell it. "
            "On a keyboard, 1 to 5 pick a tower, arrows move, Space builds or selects, U upgrades, X sells, C changes color, W starts the next wave, and F changes speed. "
            "The board is a clean vector field: raiders follow the path, and your towers have to cover the bends. "
            "Spend too early and the later waves walk through. Hold too long and the first waves chew the tape. "
            "Your best score stays on this device. No ads, no login. "
            "Circuit Box and Gem Shop are nearby if you want a quieter puzzle after the last wave. "
            "Flea Fortress Flyby is close by for another shooter when you would rather fly than build."
        ),
    },
    {
        "slug": "gravy-or-bust",
        "name": "Gravy or Bust!",
        "h1": "Gravy or Bust! — Free 3D Browser Thanksgiving Travel Game",
        "genre": "Thanksgiving travel dash",
        "related": ["mall-santa-dash", "before-the-ball", "monster-truck-rally"],
        "body": (
            "Gravy or Bust! is a free Thanksgiving travel dash you can play in the browser. "
            "It is the day before Thanksgiving. You are 900 miles from Mom's table with three pies, and dinner is at 6:00 PM. "
            "Three rides, one thumb: tap to nod along on the plane, hold to balance on the train, and tap a side to hop lanes in the last car on the lot. "
            "Tap or hold anywhere. Space works too. On the road, tap the left or right side, or use the arrow keys. "
            "Every slip costs minutes. Every run still makes it to the front door, and the Dinner Clock is the score. "
            "The trip is drawn in real 3D, from the plane cabin to the train to the last stretch of road. "
            "Your best time stays on this device. There are no ads and no login. "
            "This is a seasonal cabinet. Mall Santa Dash and Before the Ball are the other holiday dashes on the arcade shelf."
        ),
    },
    {
        "slug": "mall-santa-dash",
        "name": "Mall Santa Dash '94",
        "h1": "Mall Santa Dash '94 — Free 3D Browser Christmas Mall Runner",
        "genre": "Christmas mall runner",
        "related": ["gravy-or-bust", "before-the-ball", "powder-day-haul"],
        "body": (
            "Mall Santa Dash '94 is a free Christmas mall runner you can play in the browser. "
            "It is Christmas Eve, 5:58 PM. Run four stretches of the Mistletoe Mile Mall and reach the toy store before the grille comes down. "
            "Every checkpoint banner adds time. Grab coins, bags and toys, jump the low stuff, and dodge the shoppers. A bump costs 3 seconds. "
            "On a phone, tap the left and right pads or swipe to change lanes, and tap JUMP or swipe up to jump. "
            "On a keyboard, Left and Right or A and D change lanes, Space or Up jumps, and Down drops. "
            "The mall is drawn in real 3D, with the food court, the banners and the closing grille ahead. "
            "Your best score stays on this device. No ads, no login. "
            "This is a seasonal cabinet. Gravy or Bust! and Before the Ball are the other holiday dashes nearby."
        ),
    },
    {
        "slug": "before-the-ball",
        "name": "Before the Ball",
        "h1": "Before the Ball — Free Browser New Year's Eve Countdown Game",
        "genre": "New Year's Eve countdown",
        "related": ["mall-santa-dash", "gravy-or-bust", "creature-feature-ko"],
        "body": (
            "Before the Ball is a free New Year's Eve countdown game in the browser. "
            "It is December 31, 1999. Mom is on the cordless. Finish five party jobs and reach the window before the ball drops. "
            "Jump the Y2K glitches on the way. "
            "Move with the arrows or A and D. Jump with up, W, or Space. On a phone, use the buttons or tap the screen to jump. "
            "P pauses, M mutes, N toggles music, and R restarts. "
            "The party is a side-scrolling dash through the house: jobs first, then the window, then the ball. "
            "Miss a job and the night still runs, but the clock does not wait. "
            "Your best score stays on this device. There are no ads and no login. "
            "This is a seasonal cabinet. Mall Santa Dash '94 and Gravy or Bust! are the other holiday dashes on the arcade shelf. "
            "Creature Feature KO is nearby if you want a boss rush after the countdown."
        ),
    },
]

BY_SLUG = {g["slug"]: g for g in GAMES}

PLAY_BODY = (
    "Nostalgia Pro: The Game is a free browser demo of a retro game hunting Saturday. "
    "You get one Saturday, one budget, and every yard sale in town. Drive the map, stop at yard sales, thrift shelves, flea tables and pawn counters, and hunt for games that belong on the shelf. "
    "The demo always plays the same Saturday, so you can learn the route, the clock and the haggling without unlocking the full game. "
    "The big Drive button takes you to the next stop. Driving costs daylight. At a stop you inspect items, make offers, and decide what is worth the cash. "
    "On a phone, tap where you want to go and tap a table to shop it. On a keyboard, walk with the arrow keys or WASD and press Space at a table. "
    "Checking whether a game is already on the shelf costs time. Buying a duplicate costs points. "
    "The demo runs in the browser on desktop and mobile. There is no login. "
    "When you want more free browser games, the Nostalgia Pro Arcade has kart racing, sports, puzzles and holiday dashes. "
    "The collection home page is the photographed shelf of retro games and honest reviews."
)


def esc(s):
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def words(s):
    return len(re.findall(r"[A-Za-z0-9']+", s))


def jsonld_script(data):
    raw = json.dumps(data, ensure_ascii=False, indent=2).replace("<", "\\u003c")
    return f'<script type="application/ld+json">\n{raw}\n</script>\n'


def game_jsonld(g):
    url = f"{SITE}/arcade/{g['slug']}/"
    return {
        "@context": "https://schema.org",
        "@type": "VideoGame",
        "name": g["name"],
        "headline": g["h1"],
        "description": g["body"],
        "url": url,
        "genre": g["genre"],
        "gamePlatform": "Web browser",
        "applicationCategory": "Game",
        "operatingSystem": "Any",
        "playMode": "SinglePlayer",
        "isAccessibleForFree": True,
        "author": ORG,
        "publisher": ORG,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD", "availability": "https://schema.org/OnlineOnly"},
        "image": f"{SITE}/arcade/{g['slug']}/og.jpg",
    }


def game_info_html(g):
    related = []
    for slug in g["related"]:
        other = BY_SLUG[slug]
        related.append(f'<a href="/arcade/{esc(slug)}/">{esc(other["name"])}</a>')
    paras = g["body"]
    return (
        "<!-- np-gameinfo -->\n"
        '<article class="np-gameinfo">\n'
        f"  <h1>{esc(g['h1'])}</h1>\n"
        f"  <p>{esc(paras)}</p>\n"
        '  <p class="np-gameinfo-nav">Play more free games in the '
        '<a href="/arcade/">Nostalgia Pro Arcade</a>. Related games: '
        + " ".join(related)
        + '.</p>\n'
        "</article>\n"
        "<!-- /np-gameinfo -->\n"
    )


def stamp_game(g):
    path = os.path.join(ROOT, "arcade", g["slug"], "index.html")
    src = open(path, encoding="utf-8").read()
    n = words(g["body"])
    if not (120 <= n <= 200):
        raise SystemExit(f"{g['slug']} description is {n} words, need 120-200")
    block = game_info_html(g)
    ld = jsonld_script(game_jsonld(g))
    src = re.sub(r"<!-- np-gameinfo -->[\s\S]*?<!-- /np-gameinfo -->\n?", "", src)
    src = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>\n?', "", src)
    if "</head>" not in src or "</body>" not in src:
        raise SystemExit(f"{path} is missing head or body")
    src = src.replace("</head>", ld + "</head>", 1)
    src = src.replace("</body>", block + "</body>", 1)
    open(path, "w", encoding="utf-8").write(src)
    return n


def hub_jsonld():
    items = []
    for i, g in enumerate(GAMES, 1):
        items.append({
            "@type": "ListItem",
            "position": i,
            "url": f"{SITE}/arcade/{g['slug']}/",
            "name": g["name"],
        })
    return {
        "@context": "https://schema.org",
        "@graph": [
            {
                "@type": "CollectionPage",
                "@id": SITE + "/arcade/#page",
                "name": "Nostalgia Pro Arcade",
                "url": SITE + "/arcade/",
                "description": "Free sports, arcade and puzzle games from The Nostalgia Pro. No ads, no login.",
                "isPartOf": {"@type": "WebSite", "name": "The Nostalgia Pro", "url": SITE + "/"},
                "publisher": ORG,
                "mainEntity": {"@id": SITE + "/arcade/#games"},
            },
            {
                "@type": "ItemList",
                "@id": SITE + "/arcade/#games",
                "name": "Nostalgia Pro Arcade games",
                "numberOfItems": len(GAMES),
                "itemListElement": items,
            },
        ],
    }


def stamp_hub():
    path = os.path.join(ROOT, "arcade", "index.html")
    src = open(path, encoding="utf-8").read()
    src = re.sub(r"<!-- np-arcade-seo -->[\s\S]*?<!-- /np-arcade-seo -->\n?", "", src)
    src = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>\n?', "", src)
    h1 = (
        "<!-- np-arcade-seo -->\n"
        '<h1 class="hub-title">Nostalgia Pro Arcade — Free 3D Browser Games</h1>\n'
        "<!-- /np-arcade-seo -->\n"
    )
    if "hub-title" not in src:
        src = src.replace("</header>", "</header>\n" + h1, 1)
    # Keep a crawlable list of game links in the empty grid; hub-v2.js replaces it for players.
    links = ['<li class="gm"><div class="gm-body"><h3><a href="/arcade/%s/">%s</a></h3><p class="kind">%s</p></div></li>'
             % (esc(g["slug"]), esc(g["name"]), esc(g["genre"])) for g in GAMES]
    src = re.sub(r'<ul class="grid" id="grid">[\s\S]*?</ul>',
                 '<ul class="grid" id="grid">\n    ' + "\n    ".join(links) + "\n  </ul>",
                 src, count=1)
    src = src.replace("</head>", jsonld_script(hub_jsonld()) + "</head>", 1)
    open(path, "w", encoding="utf-8").write(src)


def stamp_play():
    path = os.path.join(ROOT, "play", "index.html")
    src = open(path, encoding="utf-8").read()
    n = words(PLAY_BODY)
    if not (120 <= n <= 200):
        raise SystemExit(f"/play/ description is {n} words, need 120-200")
    src = re.sub(r"<!-- np-gameinfo -->[\s\S]*?<!-- /np-gameinfo -->\n?", "", src)
    src = re.sub(r'<script type="application/ld\+json">[\s\S]*?</script>\n?', "", src)
    data = {
        "@context": "https://schema.org",
        "@type": "VideoGame",
        "name": "Nostalgia Pro: The Game",
        "headline": "Nostalgia Pro: The Game — Free Browser Demo",
        "description": PLAY_BODY,
        "url": SITE + "/play/",
        "genre": "Adventure",
        "gamePlatform": "Web browser",
        "applicationCategory": "Game",
        "operatingSystem": "Any",
        "playMode": "SinglePlayer",
        "isAccessibleForFree": True,
        "author": ORG,
        "publisher": ORG,
        "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD"},
        "image": SITE + "/play/og-demo.jpg",
    }
    block = (
        "<!-- np-gameinfo -->\n"
        '<article class="np-gameinfo">\n'
        "  <h1>Nostalgia Pro: The Game — Free Browser Demo</h1>\n"
        f"  <p>{esc(PLAY_BODY)}</p>\n"
        '  <p class="np-gameinfo-nav">More free games: <a href="/arcade/">Nostalgia Pro Arcade</a>. '
        'Related: <a href="/arcade/battle-karts/">Battle Karts</a> '
        '<a href="/arcade/pawn-shop-pool/">Pawn Shop Pool</a> '
        '<a href="/arcade/mall-santa-dash/">Mall Santa Dash \'94</a>.</p>\n'
        "</article>\n"
        "<!-- /np-gameinfo -->\n"
    )
    src = src.replace("</head>", jsonld_script(data) + "</head>", 1)
    src = src.replace("</body>", block + "</body>", 1)
    open(path, "w", encoding="utf-8").write(src)
    return n


def stamp_hub_css():
    path = os.path.join(ROOT, "arcade", "hub-v2.css")
    src = open(path, encoding="utf-8").read()
    rule = (".hub-title{margin:10px 0 0;text-align:center;font:700 22px/1.25 var(--round);"
            "color:#fff;text-shadow:2px 2px 0 #03154a}\n")
    if ".hub-title{" not in src:
        src = src.replace(".page{max-width:1080px;margin:0 auto;padding:0 14px 40px}\n",
                          ".page{max-width:1080px;margin:0 auto;padding:0 14px 40px}\n" + rule, 1)
        open(path, "w", encoding="utf-8").write(src)


def stamp_play_css():
    path = os.path.join(ROOT, "play", "style.css")
    src = open(path, encoding="utf-8").read()
    rule = (
        "\n/* Crawlable notes under the demo. Visible HTML, never hidden. */\n"
        ".np-gameinfo{max-width:720px;margin:0 auto;padding:22px 16px 48px;color:var(--cream);"
        "font:15px/1.55 \"Courier New\",Courier,ui-monospace,monospace}\n"
        ".np-gameinfo h1{color:var(--gold);font-size:22px;line-height:1.3;margin:0 0 12px;text-shadow:2px 2px 0 var(--ink)}\n"
        ".np-gameinfo p{margin:0 0 12px}\n"
        ".np-gameinfo a{color:var(--cyan)}\n"
        ".np-gameinfo-nav a{margin-right:10px}\n"
    )
    if ".np-gameinfo{" not in src:
        open(path, "w", encoding="utf-8").write(src.rstrip() + rule)


def main():
    if len(GAMES) != 27:
        raise SystemExit(f"expected 27 games, found {len(GAMES)}")
    counts = []
    for g in GAMES:
        counts.append((g["slug"], stamp_game(g)))
    stamp_hub()
    stamp_hub_css()
    play_n = stamp_play()
    stamp_play_css()
    print("arcade game notes:")
    for slug, n in counts:
        print(f"  {slug}: {n} words")
    print(f"play: {play_n} words")


if __name__ == "__main__":
    main()
