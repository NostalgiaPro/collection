"""Gaming headlines for /news/.

Pulls public RSS, keeps a short excerpt, and attaches an official trailer
only when the game and the channel both match. No full articles, no outlet
images. Standard library only.
"""
import datetime as dt
import difflib
import html
import json
import os
import re
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36")

# Optional. When set, trailer search uses the YouTube Data API.
# GitHub Actions secret name: YOUTUBE_API_KEY
API_ENV = "YOUTUBE_API_KEY"

FEEDS = [
    {"outlet": "IGN", "url": "https://feeds.ign.com/ign/games-all", "gaming_only": True},
    {"outlet": "GameSpot", "url": "https://www.gamespot.com/feeds/game-news/", "gaming_only": True},
    {"outlet": "Polygon", "url": "https://www.polygon.com/rss/index.xml", "gaming_only": False},
    {"outlet": "Eurogamer", "url": "https://www.eurogamer.net/feed", "gaming_only": True},
    {"outlet": "VGC", "url": "https://www.videogameschronicle.com/feed/", "gaming_only": True},
    {"outlet": "Nintendo Life", "url": "https://www.nintendolife.com/feeds/news", "gaming_only": True},
    {"outlet": "Push Square", "url": "https://www.pushsquare.com/feeds/news", "gaming_only": True},
    {"outlet": "Pure Xbox", "url": "https://www.purexbox.com/feeds/news", "gaming_only": True},
]

# Shelf titles that are real games but too generic to link from a headline.
BLOCK_KEYS = {"one", "gun", "mag", "tick", "it", "go", "max", "pit", "pop", "ace", "ice"}

# A trailer search for only the series name would attach the wrong game.
TOO_BROAD = {
    "zelda", "the legend of zelda", "mario", "super mario", "pokemon",
    "final fantasy", "resident evil", "call of duty", "assassin s creed",
    "assassins creed", "halo", "gears of war", "god of war", "tomb raider",
    "metal gear", "metal gear solid", "street fighter", "mortal kombat",
    "sonic", "sonic the hedgehog", "mega man", "castlevania", "metroid",
    "kirby", "donkey kong", "star wars", "batman", "spider man", "spiderman",
    "grand theft auto", "the witcher", "assassin creed",
}

# rank 0: publisher or platform. rank 1: IGN or GameSpot, used when no
# publisher or platform trailer matches.
OFFICIAL = {
    "playstation": 0, "playstationeurope": 0, "playstationamerica": 0,
    "xbox": 0, "nintendo": 0, "nintendoamerica": 0, "nintendoofamerica": 0,
    "nintendouk": 0, "nintendodeutschland": 0, "nintendofrance": 0,
    "rockstargames": 0, "rockstar": 0,
    "bethesda": 0, "bethesdasoftworks": 0,
    "ubisoft": 0, "electronicarts": 0, "eagames": 0, "easports": 0,
    "activision": 0, "blizzard": 0, "blizzardentertainment": 0,
    "squareenix": 0, "capcom": 0, "capcomusa": 0, "sega": 0, "segaamerica": 0,
    "bandainamco": 0, "bandainamcoent": 0, "bandainamcous": 0, "bandainamcoentertainment": 0,
    "2k": 0, "2kgames": 0, "taketwo": 0, "taketwointeractive": 0,
    "cdprojektred": 0, "cdprojekt": 0,
    "devolverdigital": 0, "annapurnainteractive": 0,
    "warnerbrosgames": 0, "wbgames": 0, "warnerbros": 0,
    "naughtydog": 0, "insomniacgames": 0, "insomniac": 0,
    "santamonicastudio": 0, "bungie": 0, "epicgames": 0,
    "supergiantgames": 0, "remedygames": 0, "remedyentertainment": 0,
    "larianstudios": 0, "atlus": 0, "atlususa": 0,
    "koeitecmo": 0, "koeitecmous": 0, "konami": 0,
    "crystaldynamics": 0, "amazongames": 0, "focusentertainment": 0,
    "thqnordic": 0, "deepsilver": 0, "gearbox": 0, "gearboxsoftware": 0,
    "platinumgames": 0, "nisamerica": 0, "spikechunsoft": 0,
    "gamefreak": 0, "hallaboratory": 0, "monolithsoft": 0,
    "suckerpunchproductions": 0, "suckerpunch": 0,
    "hellogames": 0, "paradoxinteractive": 0, "techland": 0,
    "blooberteam": 0, "ninjatheory": 0, "doublefine": 0, "mojang": 0,
    "343industries": 0, "thecoalition": 0, "playgroundgames": 0,
    "idsoftware": 0, "machinegames": 0, "arkane": 0, "arkanestudios": 0,
    "obsidian": 0, "obsidianentertainment": 0, "bioware": 0,
    "respawn": 0, "respawnentertainment": 0, "eadice": 0,
    "teamcherry": 0, "housemarque": 0, "privatedivision": 0,
    "coffeestainstudios": 0, "rawfury": 0, "rareltd": 0, "rare": 0,
    "turn10": 0, "turn10studios": 0, "firaxis": 0, "firaxisgames": 0,
    "creativeassembly": 0, "riotgames": 0, "valve": 0,
    "fromsoftware": 0, "teamcherrygames": 0,
    "ign": 1, "gamespot": 1,
}

REGION_SUFFIXES = {
    "uk", "europe", "eu", "de", "fr", "es", "jp", "japan", "latam", "brasil",
    "brazil", "au", "australia", "ca", "canada", "asia", "india", "italia",
    "italy", "nl", "pl", "sea", "anz", "us", "america", "na", "usa",
    "deutschland", "france", "espana", "mexico", "korea", "kr", "tw",
    "taiwan", "hk", "benelux", "nordic", "mea", "spain", "games", "studios",
    "entertainment", "official", "channel", "tv", "ofamerica",
}

ROMAN = {
    "i": 1, "ii": 2, "iii": 3, "iv": 4, "v": 5, "vi": 6, "vii": 7, "viii": 8,
    "ix": 9, "x": 10, "xi": 11, "xii": 12, "xiii": 13, "xiv": 14, "xv": 15, "xvi": 16,
}
SMALL = {"of", "the", "a", "an", "and"}
TRAILER_SIGNAL = re.compile(r"\b(trailers?|teasers?|announcements?|announces?|reveals?|cinematics?|premieres?)\b", re.I)
TRAILER_REJECT = re.compile(
    r"\b(reaction|reacts|breakdown|explained|theory|theories|ranking|rankings|"
    r"walkthrough|speedrun|podcast|interview|recap|review|reviews|mod|mods|"
    r"leak|leaked|rumou?rs?|let'?s play|lets play|versus|everything|news)\b",
    re.I)
NOISE = {
    "official", "trailer", "trailers", "teaser", "teasers", "reveal", "revealed",
    "revealing", "announcement", "announce", "announcing", "cinematic", "cinematics",
    "launch", "story", "gameplay", "release", "date", "world", "premiere",
    "premiered", "new", "hd", "4k", "8k", "video", "games", "game", "awards",
    "tga", "direct", "show", "live", "nintendo", "switch", "playstation", "xbox",
    "ps5", "ps4", "ps3", "ps2", "pc", "steam", "console", "series", "edition",
    "first", "look", "extended", "now", "out", "gamescom", "e3", "showcase",
    "state", "play", "developer", "direct", "overview", "intro", "introduction",
    "opening", "minutes", "minute", "gameplay", "walk", "demo",
}
for _y in range(2023, 2032):
    NOISE.add(str(_y))
    NOISE.add("#" + str(_y))

STOPWORDS = {
    "a", "an", "the", "of", "and", "or", "to", "for", "in", "on", "at", "by",
    "from", "with", "as", "is", "are", "was", "were", "be", "been", "being",
    "it", "its", "this", "that", "these", "those", "you", "your", "we", "our",
    "they", "their", "his", "her", "not", "no", "but", "if", "so", "than",
    "then", "just", "over", "into", "about", "after", "before", "during",
    "while", "vs", "versus",
}

VERBS = (
    "is|are|was|were|has|have|had|will|gets|get|got|can|could|may|might|"
    "launches|lands|arrives|coming|delayed|announced|revealed|releases|teased|teasing|"
    "won|wins|takes|heads|returns|brings|adds|drops|hits|says|said|reveals|"
    "talks|aims|looks|seems|includes|features|confirms|denies|shares|shows|"
    "teases|debuts|opens|closes|starts|ends|makes|made|wants|needs|calls|"
    "called|asks|asked|delivers|announces|explains|warns|responds|addresses|"
    "promises|plans|sets|slates|offers|gives|gave|lets|let|puts|put|keeps|"
    "kept|leaves|left|finds|found|sees|saw|goes|going|comes|came|runs|running|"
    "earns|earned|picks|picked|beats|beat|tops|topped|breaks|broke|sells|sold|"
    "costs|cost|priced|ships|shipped|drops|dropped|receives|received|getting"
)
VERB_RE = re.compile(r"\b(?:" + VERBS + r")\b", re.I)
LEADING_RE = re.compile(
    r"^(?:(?:why|how|what|when|where|watch|new|first|breaking|update|report|"
    r"exclusive|opinion|review|hands-on|hands on)\b[:\s]*)+",
    re.I)
TRAILING_JUNK = {
    "dev", "developer", "developers", "studio", "director", "lead", "boss",
    "creator", "team", "publisher", "writer", "designer", "producer", "star",
    "actor", "actress", "composer", "says", "said", "reveals", "talks", "on",
    "for", "the", "a", "an", "its", "his", "her", "their", "new", "first",
    "official", "today", "tonight", "now", "out", "just", "here", "update",
    "patch", "trailer", "gameplay", "demo", "review", "bonus", "physical",
    "limited", "dlc", "ps5", "ps4", "xbox", "switch", "pc", "steam",
    "officially", "reportedly", "apparently", "deliberately",
}
GAME_SIGNAL = re.compile(
    r"\b(game|games|gaming|gamer|trailer|dlc|gameplay|nintendo|xbox|"
    r"playstation|\bps[2345]\b|switch|steam|console|remake|remaster|rpg|"
    r"developer|studio|goty|amiibo|pre-?order|patch|esports|multiplayer|"
    r"game awards|\btga\b|expansion|season pass|collector)\b",
    re.I)
ROUNDUP_RE = re.compile(
    r"\b(podcast|poll|gallery|roundup|recap|every winner|all the winners|"
    r"nominations|winter sale|summer sale|\bsale\b|how to watch|"
    r"schedule|best of|everything announced|all the trailers|winners and losers)\b|"
    r"^how to\b",
    re.I)
ALIAS_RES = [
    (re.compile(r"\bgta\s*(?:6|vi)\b", re.I), "Grand Theft Auto VI"),
    (re.compile(r"\bgta\s*(?:5|v)\b", re.I), "Grand Theft Auto V"),
    (re.compile(r"\bgta\s*(?:4|iv)\b", re.I), "Grand Theft Auto IV"),
    (re.compile(r"\bgta\s*(?:3|iii)\b", re.I), "Grand Theft Auto III"),
    (re.compile(r"\bkotor\b", re.I), "Star Wars: Knights of the Old Republic"),
    (re.compile(r"\brdr\s*2\b", re.I), "Red Dead Redemption 2"),
    (re.compile(r"\bred dead redemption\s*(?:2|ii)\b", re.I), "Red Dead Redemption 2"),
    (re.compile(r"\bbreath of the wild\b", re.I), "The Legend of Zelda: Breath of the Wild"),
    (re.compile(r"\btears of the kingdom\b", re.I), "The Legend of Zelda: Tears of the Kingdom"),
    (re.compile(r"\bocarina of time\b", re.I), "The Legend of Zelda: Ocarina of Time"),
    (re.compile(r"\bmajora'?s mask\b", re.I), "The Legend of Zelda: Majora's Mask"),
]

AFTER_OK = {
    "is", "are", "has", "have", "had", "was", "were", "will", "gets", "got",
    "just", "the", "a", "an", "on", "for", "to", "in", "of", "and", "with",
    "from", "its", "it", "this", "that", "new", "official", "trailer", "update",
    "patch", "dlc", "review", "delayed", "delay", "announced", "revealed",
    "coming", "out", "now", "launches", "lands", "hits", "won", "wins", "takes",
    "still", "also", "be", "been", "being", "at", "by", "as", "or", "but",
    "into", "over", "after", "before", "about", "than", "then", "so", "how",
    "would", "you", "rate", "biggest", "another", "today", "tonight",
    "yesterday", "here", "all", "not", "no", "up", "back", "off", "per", "via",
    "vs", "versus", "says", "said", "reveals", "talks", "aims", "looks",
    "includes", "features", "confirms", "shares", "shows", "teases", "debuts",
    "opens", "makes", "made", "wants", "calls", "called", "asks", "can",
    "could", "may", "might", "their", "his", "her", "our", "your", "who",
    "what", "when", "where", "which", "while", "during", "because", "if",
    "too", "more", "most", "much", "many", "some", "any", "every", "only",
    "even", "already", "yet", "again", "finally", "reportedly", "officially",
    "currently", "recently", "last", "next", "first", "big", "full", "free",
    "physical", "digital", "limited", "edition", "version", "demo",
    "release", "date", "available", "exclusive",
    "day", "gets", "getting", "received", "receives", "its", "biggest",
}

SYSTEM_HINTS = [
    ("nintendo-switch-2", ["switch 2", "nintendo switch 2"]),
    ("nintendo-switch", ["nintendo switch", "switch"]),
    ("xbox-series-x-s", ["xbox series", "series x", "series s"]),
    ("xbox-one", ["xbox one"]),
    ("xbox-360", ["xbox 360", "360"]),
    ("xbox", ["xbox"]),
    ("playstation-4", ["ps4", "playstation 4", "ps 4"]),
    ("playstation-3", ["ps3", "playstation 3"]),
    ("playstation-2", ["ps2", "playstation 2"]),
    ("playstation-1", ["ps1", "playstation 1", "psx"]),
    ("nintendo-64", ["n64", "nintendo 64"]),
    ("nintendo-3ds", ["3ds"]),
    ("nintendo-ds", [" ds ", "nintendo ds"]),
    ("snes", ["snes", "super nintendo", "super nes"]),
    ("nes", [" nes "]),
    ("sega-genesis", ["genesis", "mega drive"]),
    ("sega-dreamcast", ["dreamcast"]),
    ("sega-saturn", ["saturn"]),
    ("gamecube", ["gamecube", "game cube"]),
    ("wii", [" wii "]),
    ("game-boy-color", ["game boy color", "gbc"]),
    ("game-boy", ["game boy"]),
    ("pc", [" pc ", "steam"]),
    ("psp", [" psp "]),
]


def local(tag):
    return tag.split("}")[-1] if tag else ""


def fetch(url, timeout=25, limit=3500000, data=None, headers=None):
    h = {"User-Agent": UA, "Accept-Language": "en-US,en;q=0.9"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, data=data, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read(limit)


def fold_words(s):
    s = (s or "").lower().replace("’", "'")
    s = re.sub(r"\s*\[[^\]]*\]", " ", s)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def alnum(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def tokenize(s):
    out = []
    for w in fold_words(s).split():
        # "i" stays a letter so it is not read as 1. "v" and "x" are numerals.
        if w in ROMAN and w != "i":
            out.append("#" + str(ROMAN[w]))
        elif w.isdigit():
            out.append("#" + str(int(w)))
        else:
            out.append(w)
    return out


def significant(tokens):
    return [t for t in tokens if t not in SMALL]


def parse_age_hours(text):
    t = (text or "").lower()
    t = t.replace("streamed", " ").replace("premiered", " ")
    if "watching" in t or "live now" in t:
        return None
    m = re.search(r"(\d+)\s*(minute|min|hour|hr|day|week|month|year)", t)
    if not m:
        return None
    n = int(m.group(1))
    unit = m.group(2)
    mult = [
        ("minute", 1 / 60.0), ("min", 1 / 60.0), ("month", 24 * 30.0),
        ("hour", 1.0), ("hr", 1.0), ("week", 24 * 7.0), ("year", 24 * 365.0),
        ("day", 24.0),
    ]
    for name, hours in mult:
        if unit.startswith(name):
            return n * hours
    return None


def parse_length(text):
    parts = (text or "").strip().split(":")
    if not parts or any(not p.isdigit() for p in parts):
        return None
    nums = [int(p) for p in parts]
    if len(nums) == 2:
        return nums[0] * 60 + nums[1]
    if len(nums) == 3:
        return nums[0] * 3600 + nums[1] * 60 + nums[2]
    return None


def isoformat(when):
    if when.tzinfo is None:
        when = when.replace(tzinfo=dt.timezone.utc)
    return when.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def parse_date(text):
    if not text:
        return None
    text = text.strip()
    try:
        from email.utils import parsedate_to_datetime
        when = parsedate_to_datetime(text)
        if when is not None:
            return when.astimezone(dt.timezone.utc)
    except Exception:
        pass
    try:
        when = dt.datetime.fromisoformat(text.replace("Z", "+00:00"))
        if when.tzinfo is None:
            when = when.replace(tzinfo=dt.timezone.utc)
        return when.astimezone(dt.timezone.utc)
    except Exception:
        return None


def clean_html(s):
    s = html.unescape(s or "")
    s = re.sub(r"(?is)<script[\s\S]*?</script>", " ", s)
    s = re.sub(r"(?is)<style[\s\S]*?</style>", " ", s)
    s = re.sub(r"(?s)<[^>]+>", " ", s)
    s = s.replace("\xa0", " ")
    s = re.sub(r"\s*The post .+ appeared first on .+$", "", s)
    s = re.sub(r"\s*(Read more|Continue reading|Read the full (?:article|story))\.?\s*$", "", s, flags=re.I)
    return re.sub(r"\s+", " ", s).strip()


def sentences(text):
    text = clean_html(text)
    if not text:
        return []
    # Don't break on initials ("Manni L. Perez").
    parts = re.split(r"(?<![A-Z])(?<=[.!?])\s+(?=[A-Z0-9\"“‘])", text)
    return [p.strip() for p in parts if p.strip()]


def same_line(a, b):
    fa, fb = fold_words(a), fold_words(b)
    if not fa or not fb:
        return False
    if fa == fb:
        return True
    return difflib.SequenceMatcher(None, fa, fb).ratio() >= 0.9


def excerpt_for(desc, headline):
    """At most two sentences, and never a long paste of the article."""
    kept = []
    for sent in sentences(desc):
        if same_line(sent, headline):
            continue
        if len(sent) < 40 and " " not in sent:
            continue
        # A feed sometimes ends mid-name ("Manni L."). Drop that fragment.
        if re.search(r"\s[A-Z]\.$", sent):
            continue
        kept.append(sent)
        if len(kept) == 2:
            break
    if not kept:
        return ""
    first = kept[0]
    if len(first) > 300:
        cut = first[:280].rsplit(" ", 1)[0].rstrip(".,;:")
        return cut + "…"
    if len(kept) == 1:
        return first
    both = first + " " + kept[1]
    if len(both) > 320:
        return first
    return both


def direct(item, name):
    for el in list(item):
        if local(el.tag) == name:
            return "".join(el.itertext())
    return ""


def item_link(item):
    for el in list(item):
        if local(el.tag) != "link":
            continue
        href = (el.get("href") or (el.text or "")).strip()
        if href.startswith("http://") or href.startswith("https://"):
            return href
    return ""


def item_date(item):
    for name in ("pubDate", "published", "updated", "date"):
        when = parse_date(direct(item, name))
        if when:
            return when
    for el in item.iter():
        if local(el.tag) == "date":
            when = parse_date("".join(el.itertext()))
            if when:
                return when
    return None


def categories(item):
    out = []
    for el in item.iter():
        if local(el.tag) == "category":
            text = "".join(el.itertext()).strip()
            if text:
                out.append(text)
    return out


def is_gaming(title, cats, gaming_only):
    if gaming_only:
        return True
    blob = " ".join([title] + cats)
    if GAME_SIGNAL.search(blob):
        return True
    for cat in cats:
        if re.search(r"game|play|nintendo|xbox|playstation", cat, re.I):
            return True
    return False


def parse_feed(raw, outlet, gaming_only):
    root = ET.fromstring(raw)
    nodes = [el for el in root.iter() if local(el.tag) in ("item", "entry")]
    stories = []
    for item in nodes:
        title = clean_html(direct(item, "title"))
        link = item_link(item)
        when = item_date(item)
        if not title or not link or when is None:
            continue
        if not is_gaming(title, categories(item), gaming_only):
            continue
        desc = direct(item, "description") or direct(item, "summary")
        stories.append({
            "headline": title,
            "url": link,
            "outlet": outlet,
            "published": when,
            "excerpt": excerpt_for(desc, title),
        })
    return stories


def sig_tokens(title):
    out = []
    for w in fold_words(title).split():
        if w in STOPWORDS:
            continue
        if len(w) < 2 and not w.isdigit():
            continue
        out.append(w)
    return out


GENERIC = {
    "game", "games", "awards", "award", "nintendo", "xbox", "playstation",
    "switch", "trailer", "official", "new", "update", "patch", "ps5", "ps4",
    "console", "2024", "2025", "2026", "2027", "2028", "video", "videos",
}


def same_story(a, b):
    ta, tb = sig_tokens(a), sig_tokens(b)
    if len(ta) < 3 or len(tb) < 3:
        return False
    sa, sb = set(ta), set(tb)
    inter = sa & sb
    distinctive = inter - GENERIC
    if len(distinctive) < 1 or len(inter) < 3:
        return False
    contain = len(inter) / min(len(sa), len(sb))
    jac = len(inter) / len(sa | sb)
    ratio = difflib.SequenceMatcher(None, fold_words(a), fold_words(b)).ratio()
    # Two outlets rarely use the same headline. Sharing the subject
    # (a name plus a number, or most of the shorter headline) is enough.
    if len(distinctive) >= 2 and contain >= 0.5:
        return True
    return ratio >= 0.62 or (contain >= 0.72 and jac >= 0.42)


def cluster_stories(stories):
    """One card per story. Newest item is the link; the rest are 'also'."""
    ordered = sorted(stories, key=lambda s: s["published"], reverse=True)
    groups = []
    for story in ordered:
        placed = False
        for group in groups:
            if same_story(story["headline"], group[0]["headline"]):
                group.append(story)
                placed = True
                break
        if not placed:
            groups.append([story])
    cards = []
    for group in groups:
        primary = group[0]
        also = []
        seen = {primary["outlet"]}
        for other in group[1:]:
            if other["outlet"] in seen or other["url"] == primary["url"]:
                continue
            seen.add(other["outlet"])
            also.append({"outlet": other["outlet"], "url": other["url"]})
            if len(also) == 4:
                break
        excerpt = primary["excerpt"]
        if not excerpt:
            for other in group[1:]:
                if other["excerpt"]:
                    excerpt = other["excerpt"]
                    break
        cards.append({
            "headline": primary["headline"],
            "url": primary["url"],
            "outlet": primary["outlet"],
            "published": primary["published"],
            "excerpt": excerpt,
            "also": also,
        })
    return cards


def strip_leading_quote(title):
    m = re.match(r"^[\"'“‘].+[\"'”’]\s*[–—\-]+\s*(.+)$", title.strip())
    if m:
        return m.group(1).strip()
    return title.strip()


def trim_candidate(text):
    text = LEADING_RE.sub("", text).strip(" -–—:|")
    text = re.sub(r"\s+", " ", text).strip()
    words = text.split()
    while words:
        bare = re.sub(r"[^A-Za-z0-9]+", "", words[-1]).lower()
        if bare in TRAILING_JUNK:
            words.pop()
            continue
        break
    while words and re.sub(r"[^A-Za-z0-9]+", "", words[0]).lower() in {"the", "a", "an", "new", "first"} and len(words) > 2:
        # Keep a leading "The" when the rest is a real title ("The Duskbloods").
        if words[0].lower() == "the" and len(words) <= 6:
            break
        if words[0].lower() == "the":
            break
        words.pop(0)
    return " ".join(words).strip(" -–—:|")


def looks_like_clause(text):
    if not text:
        return True
    if "," in text:
        return True
    return bool(re.match(r"^(with|after|before|during|following|as|while|amid|despite|according|sony|microsoft|nintendo|capcom|ubisoft|rockstar)\b", text, re.I)) and not re.search(r"[:]", text)


def candidate_score(name):
    folded = fold_words(name)
    if not folded or folded in TOO_BROAD:
        return None
    words = folded.split()
    if len(words) > 12:
        return None
    if len(words) == 1 and len(words[0]) < 5:
        return None
    if not any(len(w) >= 4 or w.isdigit() for w in words):
        return None
    score = 0
    if ":" in name or any(ch.isdigit() for ch in name):
        score += 20
    if 2 <= len(words) <= 8:
        score += 12
    if looks_like_clause(name):
        score -= 40
    if len(words) == 1:
        score -= 5
    return score


def game_candidates(headline):
    """Names worth a trailer search. Empty when the headline is not one game."""
    if ROUNDUP_RE.search(headline):
        return []
    found = []

    def add(name, bonus=0):
        name = trim_candidate(name)
        folded = fold_words(name)
        if re.fullmatch(r"(new |surprising )?(nintendo |sony |microsoft )?(switch 2|switch|ps5|ps4|xbox( series x)?|pc)", folded or ""):
            return
        score = candidate_score(name)
        if score is None:
            return
        found.append((score + bonus, name))

    for pattern, canonical in ALIAS_RES:
        if pattern.search(headline):
            add(canonical, 80)

    body = strip_leading_quote(headline)
    body = LEADING_RE.sub("", body).strip()
    # "The Witcher 4's director on GTA 6" is about Witcher, not GTA.
    poss = re.match(
        r"^((?:[A-Z0-9][\w:'’\-]*\s+){0,8}[A-Z0-9][\w:'’\-]*)(?:'s|’s)\b",
        body)
    if poss:
        add(poss.group(1), 100)
    if ":" in body:
        left, right = body.split(":", 1)
        if re.match(r"\s*(here|what|why|how|where|when)\b", right, re.I):
            add(left, 40)
        else:
            titled = re.search(
                r"\b([A-Z][\w'’\-]*(?:\s+(?:[A-Z0-9][\w'’\-]*|of|the|a|an|and|to|for)){1,10}"
                r":\s*[A-Z0-9][\w'’\-]*(?:\s+(?:[A-Z0-9][\w'’\-]*|of|the|a|an|and|to|for)){0,10})",
                body)
            if titled:
                chunk = titled.group(1)
                cut = VERB_RE.search(chunk)
                if cut and cut.start() > 0:
                    chunk = chunk[:cut.start()]
                add(chunk, 28)
    for numbered in re.finditer(r"\b((?:[A-Z][\w'’\-]*\s+){0,5}\d{1,4})\b", body):
        chunk = numbered.group(1)
        cut = VERB_RE.search(chunk)
        if cut and cut.start() > 0:
            chunk = chunk[:cut.start()]
        add(chunk, 24)
    match = VERB_RE.search(body)
    if match and match.start() > 0:
        add(body[:match.start()])
        # "Harley Quinn is a bonus for Injustice 3" — the game is after "for".
        tail = body[match.end():]
        for prep in re.finditer(r"\b(?:for|of)\s+([A-Z0-9][\w:'’\-]*(?:\s+[A-Z0-9][\w:'’\-]*){0,6})", tail):
            add(prep.group(1), 15)
    else:
        add(body)
        cut = re.split(r"\b(?:dlc|update|patch|demo)\b", body, maxsplit=1, flags=re.I)
        if len(cut) == 2:
            add(cut[0], 5)

    if "," in body:
        add(body.split(",")[-1])

    if not found:
        return []
    found.sort(key=lambda pair: (-pair[0], -len(pair[1])))
    best = found[0][0]
    out = []
    seen = set()
    for score, name in found:
        if score < max(8, best - 25):
            break
        key = fold_words(name)
        if key in seen:
            continue
        seen.add(key)
        out.append(name)
        if len(out) == 2:
            break
    return out


def channel_rank(name, handle):
    blobs = []
    for raw in (handle, name):
        text = raw or ""
        text = text.split("/")[-1]
        if text.startswith("@"):
            text = text[1:]
        blobs.append(alnum(text))
    blobs = [b for b in blobs if b]
    if not blobs:
        return None
    bad = ("reaction", "reacts", "fanmade", "clips", "podcast", "walkthrough",
           "letsplay", "longplay", "speedrun", "unofficial")
    joined = " ".join(blobs)
    if any(flag in joined for flag in bad):
        if not any(b in ("ign", "gamespot") for b in blobs):
            return None
    for blob in blobs:
        if blob in OFFICIAL:
            return OFFICIAL[blob]
    for blob in blobs:
        for key, rank in OFFICIAL.items():
            if len(key) < 6 or not blob.startswith(key):
                continue
            rest = blob[len(key):]
            if rest in REGION_SUFFIXES:
                return rank
    return None


def phrase_end(video_tokens, game_tokens):
    """Index just after a contiguous match of the game's words, or None."""
    need = significant(game_tokens)
    if not need:
        return None
    n = len(video_tokens)
    for start in range(n):
        vi = start
        ok = True
        for token in need:
            while vi < n and video_tokens[vi] in SMALL:
                vi += 1
            if vi >= n or video_tokens[vi] != token:
                ok = False
                break
            vi += 1
        if ok:
            return vi
    return None


def accept_trailer(video, game_name, headline):
    if not video or not re.fullmatch(r"[\w-]{11}", video.get("id") or ""):
        return False
    if video.get("rank") is None:
        return False
    title = video.get("title") or ""
    if TRAILER_REJECT.search(title):
        return False
    if re.search(r"\bgameplay\b", title, re.I) and not re.search(r"\btrailer\b", title, re.I):
        return False
    if not TRAILER_SIGNAL.search(title):
        return False
    length = video.get("length_sec")
    if length is not None and length < 20:
        return False
    vend = phrase_end(tokenize(title), tokenize(game_name))
    if vend is None:
        return False
    vtoks = tokenize(title)
    signal_at = None
    for i, token in enumerate(vtoks):
        if token in {"trailer", "trailers", "teaser", "teasers", "reveal", "revealed",
                     "announcement", "announce", "cinematic", "premiere", "premiered"}:
            signal_at = i
            break
    head = set(tokenize(headline))
    leftover = vtoks[vend:signal_at if signal_at is not None else len(vtoks)]
    for i, token in enumerate(leftover):
        if token in NOISE or token in SMALL:
            continue
        if token.startswith("#"):
            prev = leftover[i - 1] if i else ""
            if prev in {"switch", "ps", "playstation", "xbox", "series"}:
                continue
            if token in head or token in NOISE:
                continue
            if 2023 <= int(token[1:]) <= 2031:
                continue
            return False
        if token not in head:
            return False
    return True


def pick_trailer(videos, game_name, headline):
    accepted = []
    for video in videos:
        if accept_trailer(video, game_name, headline):
            age = video.get("age_hours")
            if age is None:
                age = 100000.0
            accepted.append((age, video))
    if not accepted:
        return None
    newest = min(age for age, _v in accepted)
    window = [(age, video) for age, video in accepted if age <= newest + 24 * 21]
    best_rank = min(video["rank"] for _age, video in window)
    pool = [(age, video) for age, video in window if video["rank"] == best_rank]
    pool.sort(key=lambda pair: pair[0])
    return pool[0][1]


def _runs(node):
    if not isinstance(node, dict):
        return ""
    if node.get("simpleText"):
        return node["simpleText"]
    if node.get("runs"):
        return "".join(part.get("text", "") for part in node["runs"])
    return ""


def _handle(video):
    for path in ("longBylineText", "ownerText"):
        try:
            base = video[path]["runs"][0]["navigationEndpoint"]["browseEndpoint"].get("canonicalBaseUrl") or ""
        except Exception:
            base = ""
        if base:
            return base
    return ""


def renderer_to_video(video):
    vid = video.get("videoId") or ""
    if not re.fullmatch(r"[\w-]{11}", vid):
        return None
    pub = (video.get("publishedTimeText") or {}).get("simpleText") or ""
    if "watching" in pub.lower():
        return None
    title = html.unescape(_runs(video.get("title")))
    channel = html.unescape(_runs(video.get("ownerText")))
    handle = _handle(video)
    rank = channel_rank(channel, handle)
    if rank is None:
        return None
    return {
        "id": vid,
        "title": title,
        "channel": channel,
        "handle": handle,
        "rank": rank,
        "age_hours": parse_age_hours(pub),
        "length_sec": parse_length((video.get("lengthText") or {}).get("simpleText") or ""),
        "when_label": pub,
    }


def _walk_renderers(node, hits):
    if isinstance(node, dict):
        if "videoRenderer" in node and isinstance(node["videoRenderer"], dict):
            hits.append(node["videoRenderer"])
        for value in node.values():
            _walk_renderers(value, hits)
    elif isinstance(node, list):
        for value in node:
            _walk_renderers(value, hits)


def search_innertube(query):
    body = json.dumps({
        "context": {"client": {
            "clientName": "WEB",
            "clientVersion": "2.20241201.01.00",
            "hl": "en",
            "gl": "US",
        }},
        "query": query,
    }).encode("utf-8")
    raw = fetch(
        "https://www.youtube.com/youtubei/v1/search?prettyPrint=false",
        data=body,
        headers={"Content-Type": "application/json"},
    )
    hits = []
    _walk_renderers(json.loads(raw.decode("utf-8", "replace")), hits)
    videos = []
    seen = set()
    for renderer in hits:
        video = renderer_to_video(renderer)
        if not video or video["id"] in seen:
            continue
        seen.add(video["id"])
        videos.append(video)
    return videos


def _extract_json_object(text, marker):
    i = text.find(marker)
    if i < 0:
        return None
    i = text.find("{", i)
    if i < 0:
        return None
    depth = 0
    in_str = False
    esc = False
    for j in range(i, len(text)):
        ch = text[j]
        if in_str:
            if esc:
                esc = False
            elif ch == "\\":
                esc = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return text[i:j + 1]
    return None


def search_html(query):
    url = "https://www.youtube.com/results?search_query=" + urllib.parse.quote(query)
    raw = fetch(url).decode("utf-8", "replace")
    blob = _extract_json_object(raw, "ytInitialData")
    if not blob:
        return []
    hits = []
    _walk_renderers(json.loads(blob), hits)
    videos = []
    seen = set()
    for renderer in hits:
        video = renderer_to_video(renderer)
        if not video or video["id"] in seen:
            continue
        seen.add(video["id"])
        videos.append(video)
    return videos


def search_api(query, key):
    params = urllib.parse.urlencode({
        "part": "snippet",
        "type": "video",
        "order": "date",
        "maxResults": "8",
        "videoEmbeddable": "true",
        "relevanceLanguage": "en",
        "q": query,
        "key": key,
    })
    try:
        raw = fetch("https://www.googleapis.com/youtube/v3/search?" + params)
    except Exception as ex:
        # Do not include the request URL here. It contains the API key.
        code = getattr(ex, "code", None)
        raise RuntimeError("YouTube Data API search failed (%s)" % (code or ex.__class__.__name__)) from None
    data = json.loads(raw.decode("utf-8", "replace"))
    videos = []
    for item in data.get("items") or []:
        vid = ((item.get("id") or {}).get("videoId")) or ""
        snip = item.get("snippet") or {}
        if not re.fullmatch(r"[\w-]{11}", vid):
            continue
        channel = html.unescape(snip.get("channelTitle") or "")
        rank = channel_rank(channel, "")
        if rank is None:
            continue
        published = snip.get("publishedAt") or ""
        age = None
        when = parse_date(published)
        if when:
            age = (dt.datetime.now(dt.timezone.utc) - when).total_seconds() / 3600.0
        videos.append({
            "id": vid,
            "title": html.unescape(snip.get("title") or ""),
            "channel": channel,
            "handle": "",
            "rank": rank,
            "age_hours": age,
            "length_sec": None,
            "when_label": published,
        })
    return videos


def youtube_search(query, key=None):
    """Official Data API when a key is set. Otherwise YouTube's public search."""
    if key:
        return search_api(query, key)
    try:
        videos = search_innertube(query)
        if videos:
            return videos
    except Exception:
        videos = []
    return search_html(query)


def match_trailer(headline, search):
    """search(query) -> videos. Returns (game_name, video or None)."""
    tried = None
    for name in game_candidates(headline):
        tried = name
        query = name + " official trailer"
        try:
            videos = search(query)
        except Exception:
            continue
        chosen = pick_trailer(videos, name, headline)
        if chosen:
            return name, chosen
    return tried, None


def key_ok(nkey):
    if not nkey or nkey in BLOCK_KEYS:
        return False
    if len(nkey) < 4:
        return False
    words = nkey.split()
    if len(words) == 1 and len(nkey) < 4:
        return False
    return True


def _variants(phrase):
    words = phrase.split()
    swapped = []
    changed = False
    for word in words:
        if word in ROMAN and len(word) > 1:
            swapped.append(str(ROMAN[word]))
            changed = True
        elif word.isdigit() and int(word) in {v for v in ROMAN.values()}:
            roman = {v: k for k, v in ROMAN.items()}[int(word)]
            swapped.append(roman)
            changed = True
        else:
            swapped.append(word)
    out = {phrase}
    if changed:
        out.add(" ".join(swapped))
    return out


def shelf_mentions(headline, games):
    """Collection games named in the headline, longest title first."""
    hay = fold_words(headline)
    padded = " " + hay + " "
    by_key = {}
    for game in games:
        by_key.setdefault(game["nkey"], []).append(game)
    keys = sorted((k for k in by_key if key_ok(k)), key=len, reverse=True)
    spans = []
    hits = []
    for key in keys:
        matched = False
        for phrase in _variants(key):
            needle = " " + phrase + " "
            start = 0
            while True:
                i = padded.find(needle, start)
                if i < 0:
                    break
                end = i + len(needle)
                rest = padded[end:].strip()
                nxt = rest.split(" ", 1)[0] if rest else ""
                if nxt and nxt not in AFTER_OK:
                    start = i + 1
                    continue
                if any(not (end <= a or i >= b) for a, b in spans):
                    start = i + 1
                    continue
                spans.append((i, end))
                hits.append(by_key[key])
                matched = True
                break
            if matched:
                break
        if len(hits) >= 3:
            break
    return hits


def pick_copy(copies, headline):
    folded = " " + fold_words(headline) + " "
    for system_id, hints in SYSTEM_HINTS:
        if any(hint in folded for hint in hints):
            for game in copies:
                if game["system_id"] == system_id:
                    return game
    return copies[0]


def attach_shelf(card, games):
    links = []
    seen = set()
    for copies in shelf_mentions(card["headline"], games):
        game = pick_copy(copies, card["headline"])
        if game["slug"] in seen:
            continue
        seen.add(game["slug"])
        links.append({
            "title": game["title"],
            "system": game["system"],
            "href": "/game/" + game["slug"] + ".html",
        })
    card["shelf"] = links


def select_cards(cards, now=None, limit=28):
    now = now or dt.datetime.now(dt.timezone.utc)
    def age_days(card):
        when = card["published"]
        if when.tzinfo is None:
            when = when.replace(tzinfo=dt.timezone.utc)
        return (now - when).total_seconds() / 86400.0
    fresh = [c for c in cards if age_days(c) <= 4]
    if len(fresh) < 12:
        fresh = [c for c in cards if age_days(c) <= 10]
    if len(fresh) < 8:
        fresh = list(cards)
    fresh.sort(key=lambda c: c["published"], reverse=True)
    return fresh[:limit]


def api_key():
    return (os.environ.get(API_ENV) or "").strip()
