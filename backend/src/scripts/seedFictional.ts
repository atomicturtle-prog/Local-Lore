import { prisma } from "../prisma";

const places = [
  {
    placeName: "Atlantis",
    slug: "atlantis",
    category: "Mythology / Lost Civilization",
    summary:
      "Said to have sunk beneath the ocean in a single catastrophic night, Atlantis has captivated imaginations since Plato first described it as an advanced society undone by its own hubris. Some believe it was a real place lost to time, while others see it as a moral allegory about power and downfall. Across centuries, Atlantis has evolved into a symbol of mystery, forgotten knowledge, and the enduring allure of what lies beneath the surface.",
    origin:
      "First described by the Greek philosopher Plato in his dialogues Timaeus and Critias around 360 BC. Plato claimed the story was passed down from the Athenian statesman Solon, who learned it from Egyptian priests in the city of Sais.",
    culturalImportance:
      "Atlantis has become the archetypal 'lost world' — a symbol of hubris, progress, and the fragility of civilization. It gave rise to the entire genre of lost civilization stories and continues to inspire archaeology, fiction, and pseudoscience alike.",
    notableReferences:
      "Plato's Timaeus and Critias (360 BC), Jules Verne's 20,000 Leagues Under the Sea, Disney's Atlantis: The Lost Empire, and countless works of speculative history.",
    similarPlaces: JSON.stringify(["El Dorado", "Avalon"]),
    tags: JSON.stringify(["lost city", "ancient civilization", "ocean", "mystery"]),
    tone: "mysterious",
    imageUrl: null,
  },
  {
    placeName: "Camelot",
    slug: "camelot",
    category: "Legend / Arthurian Myth",
    summary:
      "Camelot stands as the shining ideal of King Arthur's reign—a place of chivalry, unity, and noble purpose. Within its walls, the Knights of the Round Table pursued justice and honor, though the kingdom's fate was ultimately undone by betrayal and human weakness. Today, Camelot represents both the dream of a perfect society and the fragility of even the greatest ideals.",
    origin:
      "The name 'Camelot' first appears in the French poet Chrétien de Troyes' 12th-century Arthurian romances. The broader Arthurian tradition draws on earlier Welsh mythology and Geoffrey of Monmouth's Historia Regum Britanniae (c. 1136).",
    culturalImportance:
      "Camelot has served as a political metaphor for idealistic governance, most famously applied to the Kennedy administration. The Round Table's egalitarian ideal — no seat higher than any other — remains a powerful symbol of unity.",
    notableReferences:
      "T.H. White's The Once and Future King, Thomas Malory's Le Morte d'Arthur, the Camelot musical (1960), Monty Python and the Holy Grail (1975), and the BBC series Merlin (2008–2012).",
    similarPlaces: JSON.stringify(["Avalon", "Asgard"]),
    tags: JSON.stringify(["knights", "king arthur", "legend", "kingdom"]),
    tone: "heroic",
    imageUrl: null,
  },
  {
    placeName: "Avalon",
    slug: "avalon",
    category: "Mythology / Arthurian Legend",
    summary:
      "Hidden beyond the mortal world, Avalon is the mystical island where King Arthur was taken to heal after his final battle. Often described as a place of eternal spring and quiet magic, it exists somewhere between life and legend. For many, Avalon is less a location and more a promise—that some stories never truly end.",
    origin:
      "The name 'Avalon' comes from Geoffrey of Monmouth's Historia Regum Britanniae (c. 1136), derived from the Latin 'Insula Avallonis' and possibly from a Celtic word for apple.",
    culturalImportance:
      "Avalon represents the archetype of the hidden paradise — a place of healing and renewal just beyond reach. It has become a symbol for spiritual retreat, feminine power in mystical traditions, and the hope of return or resurrection.",
    notableReferences:
      "Geoffrey of Monmouth's Historia Regum Britanniae (c. 1136), Marion Zimmer Bradley's The Mists of Avalon (1983), T.H. White's The Once and Future King, Alfred Lord Tennyson's Idylls of the King.",
    similarPlaces: JSON.stringify(["Camelot", "Atlantis"]),
    tags: JSON.stringify(["island", "magic", "afterlife", "legend"]),
    tone: "ethereal",
    imageUrl: null,
  },
  {
    placeName: "Mount Olympus",
    slug: "mount-olympus",
    category: "Mythology",
    summary:
      "High above the mortal world, Mount Olympus was believed to be the home of the Greek gods, where divine dramas unfolded far from human reach. From Zeus's thunderbolts to Athena's wisdom, the mountain served as the center of power and myth. Though invisible to modern eyes, Olympus still looms large in the stories that shaped Western mythology.",
    origin:
      "Mount Olympus as the dwelling place of the gods appears in Homer's Iliad and Odyssey (8th century BC) and was central to Greek religious belief for centuries.",
    culturalImportance:
      "Olympus established the template for divine hierarchy in Western mythology — a pantheon of powerful, flawed, deeply human gods whose squabbles shape the mortal world. Its influence on Western art, literature, and philosophy is almost incalculable.",
    notableReferences:
      "Homer's Iliad and Odyssey, Hesiod's Theogony, the Percy Jackson series by Rick Riordan, Disney's Hercules (1997), God of War video game series.",
    similarPlaces: JSON.stringify(["Asgard"]),
    tags: JSON.stringify(["gods", "greek mythology", "mountain", "power"]),
    tone: "mythic",
    imageUrl: null,
  },
  {
    placeName: "El Dorado",
    slug: "el-dorado",
    category: "Legend / Exploration Myth",
    summary:
      "Originally described as a ritual involving a gilded king, El Dorado evolved into the legend of an entire city of gold hidden deep in South America. Explorers risked everything searching for its riches, often with tragic results. Over time, El Dorado became less about gold and more about the human obsession with unattainable dreams.",
    origin:
      "The legend originated with Spanish conquistadors in the 1530s–40s who heard stories of a Muisca chief who performed a ritual of covering himself in gold and diving into Lake Guatavita in present-day Colombia.",
    culturalImportance:
      "El Dorado has become the archetypal symbol of the impossible dream — the treasure that is always just beyond reach. It drives exploration narratives and serves as a metaphor for obsession and colonial greed.",
    notableReferences:
      "Voltaire's Candide (1759), Sir Walter Raleigh's The Discovery of Guiana (1595), DreamWorks' The Road to El Dorado (2000), Werner Herzog's Aguirre, the Wrath of God (1972).",
    similarPlaces: JSON.stringify(["Atlantis"]),
    tags: JSON.stringify(["gold", "exploration", "lost city", "legend"]),
    tone: "obsessive",
    imageUrl: null,
  },
  {
    placeName: "North Pole (Santa's Workshop)",
    slug: "north-pole",
    category: "Folklore / Cultural Myth",
    summary:
      "Far beyond mapped territory, the North Pole is imagined as the bustling workshop of Santa Claus, where toys are crafted year-round by unseen helpers. Rooted in centuries of winter folklore and gift-giving traditions, it has become a symbol of generosity, wonder, and childhood imagination. Though no map will lead you there, its presence is felt every holiday season.",
    origin:
      "The association of Santa Claus with the North Pole was popularized by American cartoonist Thomas Nast in his Harper's Weekly illustrations from the 1860s–1880s.",
    culturalImportance:
      "Santa's North Pole serves as a potent symbol of the magic of childhood belief and collective seasonal ritual. It transcends religion to become a shared imaginary geography that binds generations together through the ritual of Christmas.",
    notableReferences:
      "Thomas Nast's Harper's Weekly illustrations (1863–1886), Miracle on 34th Street (1947), Elf (2003), The Polar Express (2004), Arthur Christmas (2011).",
    similarPlaces: JSON.stringify(["Neverland"]),
    tags: JSON.stringify(["holiday", "magic", "winter", "folklore"]),
    tone: "whimsical",
    imageUrl: null,
  },
  {
    placeName: "Neverland",
    slug: "neverland",
    category: "Fictional World",
    summary:
      "Neverland is a place where children never grow up and adventure never ends, inhabited by pirates, lost boys, and creatures of magic. It exists just beyond reality, reachable only by those who still believe in flight and imagination. Beneath its whimsy lies a deeper tension between innocence and the inevitability of growing up.",
    origin:
      "Created by Scottish playwright J.M. Barrie, first appearing in his 1902 novel The Little White Bird and fully realized in the 1904 play Peter Pan, or The Boy Who Wouldn't Grow Up.",
    culturalImportance:
      "Neverland has become the defining symbol in Western culture for the magic and tragedy of childhood — a place that represents both the beauty of imagination and the melancholy of growing up. Peter Pan Syndrome takes its name from Barrie's character.",
    notableReferences:
      "J.M. Barrie's Peter and Wendy (1911), Disney's Peter Pan (1953), Steven Spielberg's Hook (1991), Finding Neverland (2004).",
    similarPlaces: JSON.stringify(["Wonderland"]),
    tags: JSON.stringify(["fantasy", "youth", "magic", "adventure"]),
    tone: "dreamlike",
    imageUrl: null,
  },
  {
    placeName: "Wonderland",
    slug: "wonderland",
    category: "Fictional World",
    summary:
      "A world governed by nonsense and shifting logic, Wonderland turns reality inside out at every turn. Its strange inhabitants challenge the boundaries of reason and identity. What begins as a curious journey becomes a surreal exploration of perception and self.",
    origin:
      "Created by Oxford mathematician Charles Lutwidge Dodgson, writing as Lewis Carroll, in Alice's Adventures in Wonderland (1865) and its sequel Through the Looking-Glass (1871).",
    culturalImportance:
      "Wonderland has become one of the most potent symbols of the surreal and the irrational in Western culture. It influenced the Surrealist movement, psychedelic culture of the 1960s, and the entire tradition of literary nonsense. The phrase 'down the rabbit hole' has entered everyday language.",
    notableReferences:
      "Lewis Carroll's Alice's Adventures in Wonderland (1865) and Through the Looking-Glass (1871), Disney's Alice in Wonderland (1951), Tim Burton's Alice in Wonderland (2010).",
    similarPlaces: JSON.stringify(["Neverland"]),
    tags: JSON.stringify(["surreal", "fantasy", "logic", "dream"]),
    tone: "surreal",
    imageUrl: null,
  },
  {
    placeName: "Oz",
    slug: "oz",
    category: "Fictional World",
    summary:
      "Beyond a whirlwind lies Oz, a vibrant land of emerald cities, enchanted forests, and unlikely heroes. Though filled with magic, its greatest stories are about courage, friendship, and finding one's way home. Oz endures as a place where ordinary people discover extraordinary strength.",
    origin:
      "Created by L. Frank Baum in The Wonderful Wizard of Oz (1900). The land of Oz was expanded across 14 novels by Baum and further elaborated by later authors, becoming one of the most detailed fictional universes in American literature.",
    culturalImportance:
      "Oz has become a defining symbol of the American imagination — a place where anyone can find what they lack if they're willing to search for it. The 1939 MGM film cemented it as a cultural landmark, and phrases like 'We're not in Kansas anymore' have entered universal usage.",
    notableReferences:
      "L. Frank Baum's The Wonderful Wizard of Oz (1900), the MGM film The Wizard of Oz (1939), Gregory Maguire's Wicked (1995), the Broadway musical Wicked (2003).",
    similarPlaces: JSON.stringify(["The Shire"]),
    tags: JSON.stringify(["journey", "magic", "friendship", "adventure"]),
    tone: "uplifting",
    imageUrl: null,
  },
  {
    placeName: "Stars Hollow",
    slug: "stars-hollow",
    category: "Fictional Town / Fan Favorite",
    summary:
      "A cozy New England town filled with quirky traditions and close-knit relationships, Stars Hollow feels like a place that exists just out of reach. Its charm lies in the rhythm of everyday life—festivals, coffee shops, and familiar faces. It represents comfort, nostalgia, and community.",
    origin:
      "Created by Amy Sherman-Palladino for the WB/CW drama Gilmore Girls, which premiered in October 2000. The town was inspired by Washington Depot, Connecticut.",
    culturalImportance:
      "Stars Hollow has become a cultural touchstone for a certain vision of small-town American life — cozy, literate, fast-talking, and warm. It shaped a generation's aesthetic sensibilities around coffee, autumn leaves, and the comfort of community.",
    notableReferences:
      "Gilmore Girls (WB/CW, 2000–2007), Gilmore Girls: A Year in the Life (Netflix, 2016), numerous fan pilgrimages to Washington Depot, CT.",
    similarPlaces: JSON.stringify(["Twin Peaks"]),
    tags: JSON.stringify(["small town", "cozy", "community", "nostalgia"]),
    tone: "cozy",
    imageUrl: null,
  },
  {
    placeName: "Arkham, Massachusetts",
    slug: "arkham-massachusetts",
    category: "Fictional World / Horror Mythos",
    summary:
      "A quiet New England town on the surface, Arkham hides a darker truth tied to ancient knowledge and cosmic horror. Scholars who seek answers often uncover truths better left buried. In Arkham, reality itself feels unstable.",
    origin:
      "Created by H.P. Lovecraft, first appearing in his 1920 story 'The Picture in the House.' The city became a recurring setting throughout Lovecraft's Cthulhu Mythos, hosting Miskatonic University.",
    culturalImportance:
      "Arkham established the template for the 'cursed New England town' in horror fiction — a place where old knowledge and new terrors collide. Its influence extends to tabletop gaming (Arkham Horror) and the entire tradition of New England gothic horror.",
    notableReferences:
      "H.P. Lovecraft's Cthulhu Mythos stories (1920s–1930s), Arkham Horror board game (1987–present), Call of Cthulhu tabletop RPG.",
    similarPlaces: JSON.stringify(["R'lyeh"]),
    tags: JSON.stringify(["horror", "mystery", "cosmic", "dark"]),
    tone: "ominous",
    imageUrl: null,
  },
  {
    placeName: "Gotham City",
    slug: "gotham-city",
    category: "Fictional City",
    summary:
      "Shrouded in shadow and corruption, Gotham City is a place where crime thrives and hope struggles to survive. Its skyline reflects both ambition and decay. Gotham endures as a symbol of a city constantly fighting itself.",
    origin:
      "Created by Bob Kane and Bill Finger as the home of Batman, first appearing in Detective Comics #27 (1939). The city was modeled on New York City but exaggerated its darker qualities to reflect the noir sensibility of the Batman stories.",
    culturalImportance:
      "Gotham City has become one of the most recognizable fictional cities in popular culture — a symbol of urban decay, systemic corruption, and the idea that a city can be both worth saving and nearly impossible to redeem.",
    notableReferences:
      "DC Comics Batman series (1939–present), Tim Burton's Batman (1989), Christopher Nolan's The Dark Knight trilogy (2005–2012), Batman: The Animated Series (1992–1995).",
    similarPlaces: JSON.stringify(["Metropolis"]),
    tags: JSON.stringify(["crime", "dark", "city", "justice"]),
    tone: "gritty",
    imageUrl: null,
  },
  {
    placeName: "Metropolis",
    slug: "metropolis",
    category: "Fictional City",
    summary:
      "Bright and ambitious, Metropolis represents progress and possibility. It is a place where extraordinary individuals walk among ordinary people, and hope often prevails. At its core, it embodies optimism and the belief in a better future.",
    origin:
      "Created by Jerry Siegel and Joe Shuster as the home of Superman, first appearing in Action Comics #1 (1938). The city was modeled on New York City, Toronto, and the futuristic aesthetic of Fritz Lang's 1927 film Metropolis.",
    culturalImportance:
      "Metropolis stands as the counterpoint to Gotham — a city of light and hope rather than shadow and corruption. It embodies the American ideal of progress, opportunity, and the belief that good will ultimately triumph.",
    notableReferences:
      "DC Comics Superman series (1938–present), the Christopher Reeve Superman films (1978–1987), Man of Steel (2013), Lois & Clark: The New Adventures of Superman (1993–1997).",
    similarPlaces: JSON.stringify(["Gotham City"]),
    tags: JSON.stringify(["future", "hope", "city", "progress"]),
    tone: "optimistic",
    imageUrl: null,
  },
  {
    placeName: "R'lyeh",
    slug: "rlyeh",
    category: "Mythology / Cosmic Horror",
    summary:
      "Sunken beneath the ocean, R'lyeh is said to house an ancient being waiting to rise again. Its impossible geometry defies understanding, making it one of the most unsettling places in fiction. Even thinking about it can distort the mind.",
    origin:
      "Created by H.P. Lovecraft in his 1928 short story 'The Call of Cthulhu.' R'lyeh is the sunken city where the cosmic entity Cthulhu lies in a death-like sleep, dreaming and sending psychic signals to sensitive minds across the world.",
    culturalImportance:
      "R'lyeh introduced the concept of non-Euclidean architecture into horror fiction — a place where the geometry itself is wrong and reality becomes unreliable. It has become the defining image of cosmic horror and the unknowable.",
    notableReferences:
      "H.P. Lovecraft's 'The Call of Cthulhu' (1928), Call of Cthulhu tabletop RPG, Arkham Horror board game, countless works of Lovecraftian fiction and media.",
    similarPlaces: JSON.stringify(["Arkham, Massachusetts"]),
    tags: JSON.stringify(["cosmic", "horror", "ancient", "ocean"]),
    tone: "terrifying",
    imageUrl: null,
  },
  {
    placeName: "Hogsmeade",
    slug: "hogsmeade",
    category: "Fictional Village",
    summary:
      "A charming village filled with magical shops and cozy corners, Hogsmeade offers a glimpse into everyday life in a hidden world. Its snow-covered streets feel both familiar and enchanted. It's a place where magic feels lived-in and real.",
    origin:
      "Created by J.K. Rowling, first appearing in Harry Potter and the Prisoner of Azkaban (1999). Hogsmeade is the only all-wizard village in Britain in the Harry Potter universe, located near Hogwarts School.",
    culturalImportance:
      "Hogsmeade made the magical world of Harry Potter feel tangible and lived-in. The Three Broomsticks, Honeydukes, and Zonko's gave the wizarding world an everyday texture that resonated deeply with readers and became one of the most beloved settings in the series.",
    notableReferences:
      "J.K. Rowling's Harry Potter series (1997–2007), the Harry Potter film series (2001–2011), The Wizarding World of Harry Potter theme park.",
    similarPlaces: JSON.stringify(["Diagon Alley"]),
    tags: JSON.stringify(["village", "magic", "cozy", "fantasy"]),
    tone: "charming",
    imageUrl: null,
  },
  {
    placeName: "Diagon Alley",
    slug: "diagon-alley",
    category: "Fictional Marketplace",
    summary:
      "Hidden behind an ordinary entrance, Diagon Alley is a bustling marketplace filled with magical goods and hidden surprises. Every shop holds something unexpected. It captures the thrill of discovering a world just beyond reality.",
    origin:
      "Created by J.K. Rowling, first appearing in Harry Potter and the Philosopher's Stone (1997). Diagon Alley is the hidden London shopping district where wizards purchase their supplies, accessible through a magical entrance in the Leaky Cauldron pub.",
    culturalImportance:
      "Diagon Alley crystallized the sense of wonder at the heart of the Harry Potter series — the idea that a hidden magical world exists just behind ordinary London. It became one of the most beloved fictional marketplaces in popular culture.",
    notableReferences:
      "J.K. Rowling's Harry Potter and the Philosopher's Stone (1997) and subsequent novels, the Harry Potter film series, The Wizarding World of Harry Potter theme park.",
    similarPlaces: JSON.stringify(["Hogsmeade"]),
    tags: JSON.stringify(["market", "magic", "hidden world", "discovery"]),
    tone: "lively",
    imageUrl: null,
  },
  {
    placeName: "Twin Peaks",
    slug: "twin-peaks",
    category: "Fictional Town / Mystery",
    summary:
      "At first glance, Twin Peaks is a quiet town surrounded by natural beauty, but beneath its surface lies something far stranger. Unexplained events and eerie forces shape its identity. It's a place where mystery never fully resolves.",
    origin:
      "Created by David Lynch and Mark Frost for the ABC television series Twin Peaks (1990–1991). The town was filmed primarily in Snoqualmie and North Bend, Washington, and drew on Lynch's fascination with the dark secrets beneath American suburban life.",
    culturalImportance:
      "Twin Peaks fundamentally changed television storytelling, introducing serialized mystery and surrealist horror to mainstream audiences. Its vision of an idyllic small town hiding profound darkness became a touchstone for the prestige television era.",
    notableReferences:
      "Twin Peaks (ABC, 1990–1991), Twin Peaks: Fire Walk with Me (1992 film), Twin Peaks: The Return (Showtime, 2017), Mark Frost's The Secret History of Twin Peaks (2016).",
    similarPlaces: JSON.stringify(["Stars Hollow"]),
    tags: JSON.stringify(["mystery", "strange", "town", "eerie"]),
    tone: "unsettling",
    imageUrl: null,
  },
  {
    placeName: "The Shire",
    slug: "the-shire",
    category: "Fictional World",
    summary:
      "A peaceful land of rolling hills and simple living, the Shire is home to those who value comfort over adventure—until adventure finds them. Its quiet beauty makes it worth protecting. It reminds us that even the smallest places matter.",
    origin:
      "Created by J.R.R. Tolkien in The Hobbit (1937) and expanded in The Lord of the Rings (1954–1955). The Shire was inspired by the English countryside of Tolkien's childhood and the rural landscapes of the West Midlands.",
    culturalImportance:
      "The Shire established the archetype of the idyllic homeland in fantasy literature — a place of comfort and innocence that heroes must leave and then fight to preserve. It gave the Lord of the Rings its emotional core: the idea that small, quiet places are worth the greatest sacrifices.",
    notableReferences:
      "J.R.R. Tolkien's The Hobbit (1937) and The Lord of the Rings (1954–1955), Peter Jackson's film trilogy (2001–2003), The Hobbit film trilogy (2012–2014).",
    similarPlaces: JSON.stringify(["Oz"]),
    tags: JSON.stringify(["peaceful", "home", "nature", "fantasy"]),
    tone: "warm",
    imageUrl: null,
  },
  {
    placeName: "Asgard",
    slug: "asgard",
    category: "Mythology",
    summary:
      "Asgard is the realm of the Norse gods, a place of strength, destiny, and looming prophecy. Connected to the human world by a shimmering bridge, it stands at the center of mythic conflict. Its stories explore both glory and inevitable endings.",
    origin:
      "Asgard originates in Norse mythology as described in the Prose Edda (c. 1220) by Snorri Sturluson and the Poetic Edda. It is the realm of the Aesir gods, ruled by Odin, and connected to the other nine realms via the world tree Yggdrasil.",
    culturalImportance:
      "Asgard is the center of Norse cosmology — a realm that embodies the Norse values of strength, fate, and the nobility of facing inevitable doom. Its mythology, particularly the prophecy of Ragnarok, has deeply influenced modern fantasy, literature, and popular culture.",
    notableReferences:
      "The Prose Edda and Poetic Edda (13th century), Marvel's Thor comics (1962–present), the Thor film series (2011–present), Neil Gaiman's Norse Mythology (2017).",
    similarPlaces: JSON.stringify(["Mount Olympus"]),
    tags: JSON.stringify(["norse", "gods", "destiny", "myth"]),
    tone: "epic",
    imageUrl: null,
  },
  {
    placeName: "Sleepy Hollow",
    slug: "sleepy-hollow",
    category: "Folklore / American Legend",
    summary:
      "Known for its quiet charm and lingering mist, Sleepy Hollow is forever tied to the legend of the Headless Horseman. The story blends fear and folklore, turning an ordinary place into something unforgettable. It remains one of America's most enduring supernatural tales.",
    origin:
      "Created by Washington Irving in his 1820 short story 'The Legend of Sleepy Hollow,' published in The Sketch Book of Geoffrey Crayon, Gent. The story is set in the real town of Sleepy Hollow (formerly North Tarrytown) in New York's Hudson Valley.",
    culturalImportance:
      "Sleepy Hollow gave American literature one of its first and most enduring homegrown monsters, and established the Hudson Valley as a landscape of gothic imagination. It is one of the earliest examples of American horror fiction and remains a touchstone of Halloween culture.",
    notableReferences:
      "Washington Irving's 'The Legend of Sleepy Hollow' (1820), Tim Burton's Sleepy Hollow (1999 film), the Fox TV series Sleepy Hollow (2013–2017), the real town of Sleepy Hollow, NY.",
    similarPlaces: JSON.stringify(["Twin Peaks"]),
    tags: JSON.stringify(["ghost", "legend", "american folklore", "mystery"]),
    tone: "spooky",
    imageUrl: null,
  },
];

async function main(): Promise<void> {
  console.log("Seeding fictional places...");
  for (const place of places) {
    await prisma.fictionalPlaceResult.upsert({
      where: { slug: place.slug },
      update: place,
      create: place,
    });
    console.log(`  Upserted: ${place.placeName}`);
  }
  console.log(`Done. Seeded ${places.length} fictional places.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
