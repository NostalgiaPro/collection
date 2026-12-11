#!/usr/bin/env python3
"""Offline checks for the gaming news builder. No network."""
import datetime as dt
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import newsfeed as nf

FAILS = []


def check(name, ok):
    print(("ok  " if ok else "FAIL") + "  " + name)
    if not ok:
        FAILS.append(name)


def test_excerpt():
    article = (
        "BioShock is coming back in a new form. "
        "The team walked through the opening hour and the changes to the first fight. "
        "A third sentence should never be copied onto the page. "
        "A fourth sentence is the rest of a full article that we do not republish. "
        "A fifth sentence keeps going so a feed that pastes the whole story stays short."
    )
    out = nf.excerpt_for(article, "BioShock returns")
    check("excerpt is two sentences", out.count(".") == 2 and "third sentence" not in out)
    check("excerpt stays short", len(out) <= 320)
    echoed = nf.excerpt_for("BioShock returns. The studio confirmed the remake.", "BioShock returns")
    check("excerpt skips a sentence that repeats the headline", echoed.startswith("The studio"))
    long = "Word " * 80 + "end."
    clipped = nf.excerpt_for(long, "Other")
    check("one huge sentence is cut", len(clipped) <= 300 and clipped.endswith("…"))


def test_dedupe():
    a = "With the results in, GTA 6 is the big winner of this year's The Game Awards"
    b = "GTA 6 Is Now The Biggest Winner In TGA History, But With A Big Asterisk"
    c = "Capcom Got 13 Nominations At The Game Awards And Somehow Won Absolutely Nothing"
    d = "Poll: So, How Would You Rate The Game Awards 2026?"
    check("same GTA story dedupes", nf.same_story(a, b))
    check("a different GTA story stays separate", not nf.same_story(a, "GTA 6 patch notes change the weapons on PS5"))
    check("Capcom nominations stay separate", not nf.same_story(a, c))
    check("a poll about the show stays separate", not nf.same_story(a, d))


def test_candidates():
    cases = {
        "GTA 6 Is Now The Biggest Winner In TGA History": "grand theft auto #6",
        "The Duskbloods is getting a limited edition Nintendo Switch 2": "duskbloods",
        "Harley Quinn Is a Pre-Order Bonus for Injustice 3": "injustice #3",
        "Star Wars: Knights of the Old Republic Remake Dev Says It Hasn't Signed Any Xbox Deal": "knights of the old republic remake",
        "Why The Witcher 4 Has Lady Gaga In A Major Role": "witcher #4",
        "‘This Is an Exploration of Morality’ – BioShock Memento Mori Will Once Again Dig In": "bioshock memento mori",
        "How the BioShock Remake Aims To Improve a Classic": "bioshock remake",
        "First Hollow Knight: Silksong DLC Sea of Sorrow Out Now on PS5": "hollow knight silksong",
        "Gears Of War: E-Day Gets Another Update On Xbox": "gears of war e day",
    }
    for headline, needle in cases.items():
        names = nf.game_candidates(headline)
        blob = " | ".join(" ".join(nf.tokenize(n)) for n in names)
        check("candidate " + needle, needle in blob)
    check("roundup has no trailer target", nf.game_candidates("Podcast: Was that the best Game Awards yet?") == [])
    check("nominations roundup has no trailer target", nf.game_candidates("Capcom Got 13 Nominations At The Game Awards And Won Nothing") == [])
    check("sale roundup has no trailer target", nf.game_candidates("Fanatical’s Winter Sale has started, including Ace Attorney") == [])
    check("bare Zelda is too broad to search", nf.game_candidates("The Legend of Zelda was teased during the show") == [])
    witcher = nf.game_candidates("The Witcher 4’s Game Director on a GTA 5 to GTA 6-Style Generation Leap: ‘For Sure’")
    check("the subject beats a later GTA mention", bool(witcher) and "witcher" in nf.fold_words(witcher[0]) and not any("theft" in nf.fold_words(n) for n in witcher))
    kotor = nf.game_candidates("Knights of the Old Republic Remake Lead Officially Reveals Where the RPG Fits")
    check("kotor title drops the word lead", bool(kotor) and "lead" not in nf.fold_words(kotor[0]) and "remake" in nf.fold_words(kotor[0]))
    hearts = " | ".join(" ".join(nf.tokenize(n)) for n in nf.game_candidates("Kingdom Hearts 4 Teased Final Fantasy’s Return"))
    check("teased still finds the game", "kingdom hearts #4" in hearts)


def video(vid, title, channel, handle, age, length="1:30"):
    return {
        "id": vid,
        "title": title,
        "channel": channel,
        "handle": handle,
        "rank": nf.channel_rank(channel, handle),
        "age_hours": age,
        "length_sec": nf.parse_length(length),
        "when_label": "",
    }


def test_trailers():
    gta = [
        video("aaaaaaaaaaa", "Grand Theft Auto VI Launch Trailer", "Rockstar Games", "/@RockstarGames", 24 * 30),
        video("bbbbbbbbbbb", "Grand Theft Auto VI: Out Now", "Rockstar Games", "/@RockstarGames", 24 * 30, "0:30"),
        video("ccccccccccc", "GTA 6 MARATHON | Official Trailer", "Kai Cenat Live", "/@KaiCenatLive", 24 * 10, "2:59"),
        video("ddddddddddd", "GTA 6 PS5 Pro Gameplay - 15 Minutes", "IGN", "/@IGN", 24, "14:51"),
        video("eeeeeeeeeee", "Grand Theft Auto VI Trailer 2", "Rockstar Games", "/@RockstarGames", 24 * 365),
    ]
    chosen = nf.pick_trailer(gta, "Grand Theft Auto VI", "GTA 6 Is Now The Biggest Winner")
    check("GTA trailer is Rockstar's launch trailer", chosen and chosen["id"] == "aaaaaaaaaaa")

    wrong = nf.pick_trailer(
        [video("fffffffffff", "BioShock Infinite Official Trailer", "2K", "/@2K", 24 * 400)],
        "BioShock",
        "The BioShock Remake Aims To Improve a Classic",
    )
    check("BioShock Infinite is not the BioShock remake", wrong is None)

    dusk = [
        video("ggggggggggg", "The Duskbloods – Nintendo Switch 2 – The Game Awards 2026 Trailer", "Nintendo of America", "/@NintendoAmerica", 11),
        video("hhhhhhhhhhh", "The Duskbloods - Official Release Date Trailer", "IGN", "/@IGN", 11),
        video("iiiiiiiiiii", "The Duskbloods - Gameplay Explained", "GameSpot", "/@gamespot", 24 * 90, "6:00"),
    ]
    picked = nf.pick_trailer(dusk, "The Duskbloods", "The Duskbloods is getting a limited edition")
    check("platform trailer beats IGN when both are new", picked and picked["id"] == "ggggggggggg")

    old = nf.pick_trailer(
        [
            video("jjjjjjjjjjj", "Halo 3 Official Trailer", "Xbox", "/@Xbox", 24 * 400),
            video("kkkkkkkkkkk", "Halo Official Trailer", "IGN", "/@IGN", 5),
        ],
        "Halo",
        "Halo gets a surprise trailer",
    )
    # "Halo" is too broad for game_candidates, but pick_trailer itself must
    # not treat Halo 3 as Halo. The IGN video matches "Halo" and is the one
    # inside the freshness window.
    check("an old numbered trailer does not beat a new one", old and old["id"] == "kkkkkkkkkkk")
    check("Halo 3 title is rejected for a Halo story", not nf.accept_trailer(
        video("jjjjjjjjjjj", "Halo 3 Official Trailer", "Xbox", "/@Xbox", 24),
        "Halo",
        "Halo gets a surprise trailer",
    ))


def test_shelf():
    games = [
        {"title": "Dying Light", "nkey": "dying light", "system": "Xbox One", "system_id": "xbox-one", "slug": "dying-light-xbox-one"},
        {"title": "Dying Light 2", "nkey": "dying light 2", "system": "PlayStation 5", "system_id": "playstation-5", "slug": "dying-light-2-ps5"},
        {"title": "Gun", "nkey": "gun", "system": "Xbox", "system_id": "xbox", "slug": "gun-xbox"},
        {"title": "Gears of War", "nkey": "gears of war", "system": "Xbox 360", "system_id": "xbox-360", "slug": "gears-of-war-xbox-360"},
        {"title": "Doom", "nkey": "doom", "system": "SNES", "system_id": "snes", "slug": "doom-snes"},
        {"title": "Doom 3", "nkey": "doom 3", "system": "Xbox", "system_id": "xbox", "slug": "doom-3-xbox"},
        {"title": "Contra", "nkey": "contra", "system": "NES", "system_id": "nes", "slug": "contra-nes"},
        {"title": "Final Fantasy VII", "nkey": "final fantasy vii", "system": "PlayStation 1", "system_id": "playstation-1", "slug": "final-fantasy-vii-playstation-1"},
        {"title": "Star Wars: Knights of the Old Republic", "nkey": "star wars knights of the old republic", "system": "Xbox", "system_id": "xbox", "slug": "star-wars-knights-of-the-old-republic-xbox"},
    ]
    def titles(headline):
        return [group[0]["title"] for group in nf.shelf_mentions(headline, games)]
    check("Dying Light 2 does not link the first game", titles("Dying Light 2 Has Just Received Its Biggest Xbox Reduction") == ["Dying Light 2"])
    check("Gun is too generic to link", titles("The gun in this shooter was nerfed") == [])
    check("E-Day does not link the original Gears of War", titles("Gears Of War: E-Day Gets Another Update") == [])
    check("Doom 3 links Doom 3", titles("Doom 3 is playable again") == ["Doom 3"])
    check("Contra links Contra", titles("Contra is still the one I replay") == ["Contra"])
    check("FF7 matches a roman or a digit", titles("Final Fantasy 7 is on sale") == ["Final Fantasy VII"])
    check("a remake does not link the original", titles("Star Wars: Knights of the Old Republic Remake Dev Says It Hasn't Signed") == [])


def test_gaming_filter():
    check("indiana jones comic is not gaming", not nf.is_gaming("Indiana Jones Officially Returning in 2027 to Fight Dracula", ["Comics"], False))
    check("a game headline on Polygon stays", nf.is_gaming("Lord of the Rings fans are getting the Legolas game", ["Gaming"], False))
    check("gaming-only feeds keep every item", nf.is_gaming("Studio posts a photo", [], True))


def test_home_block():
    import build_news
    stories = []
    for i in range(6):
        stories.append({
            "headline": "Story %d headline" % i,
            "url": "https://www.ign.com/articles/story-%d" % i,
            "outlet": "IGN",
            "published": "2026-12-11T16:%02d:00Z" % i,
            "trailer": {"id": "abcdefghijk", "title": "nope", "channel": "X", "url": "https://www.youtube.com/watch?v=abcdefghijk"},
        })
    html = build_news.home_block(stories)
    check("homepage keeps five headlines", html.count("<li>") == 5)
    check("homepage links the original article", "https://www.ign.com/articles/story-0" in html)
    check("homepage names the outlet", "IGN" in html and "hp-news-label" in html)
    check("homepage has a time", "datetime=" in html and ("AM" in html or "PM" in html))
    check("homepage links to the news page", 'href="/news/"' in html and "All gaming news" in html)
    check("homepage has no trailer embed", "iframe" not in html.lower() and "youtube" not in html.lower())


def test_channel_rank():
    check("Rockstar is a publisher", nf.channel_rank("Rockstar Games", "/@RockstarGames") == 0)
    check("Nintendo of America is a platform", nf.channel_rank("Nintendo of America", "/@NintendoAmerica") == 0)
    check("IGN is press", nf.channel_rank("IGN", "/@IGN") == 1)
    check("a reaction channel is rejected", nf.channel_rank("GTA Trailers Clips", "/@GTATrailerClips") is None)
    check("a random channel is rejected", nf.channel_rank("Kai Cenat Live", "/@KaiCenatLive") is None)


if __name__ == "__main__":
    test_excerpt()
    test_dedupe()
    test_candidates()
    test_trailers()
    test_shelf()
    test_gaming_filter()
    test_home_block()
    test_channel_rank()
    if FAILS:
        print("\n%d failed" % len(FAILS))
        sys.exit(1)
    print("\nall passed")
