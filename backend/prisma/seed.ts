import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  // Clear existing data to avoid duplicates on re-run
  await prisma.storyTrailItem.deleteMany();
  await prisma.storyTrail.deleteMany();
  await prisma.storyResult.deleteMany();
  await prisma.searchCache.deleteMany();

  // Create all story results
  const stories = await prisma.storyResult.createManyAndReturn({
    data: [
      // ── LOS ANGELES ──
      {
        id: "story-la-chinatown",
        title: "Chinatown (1974): The Water Conspiracy",
        category: "history",
        sourceType: "Film / Historical Event",
        placeName: "Downtown Los Angeles, CA",
        localArea: "Chinatown",
        latitude: 34.0522,
        longitude: -118.2537,
        summary:
          "Roman Polanski's neo-noir masterpiece dramatizes the real Los Angeles water scandal of the early 1900s, in which tycoon William Mulholland engineered the theft of Owens Valley water to fuel LA's explosive growth. Jake Gittes unravels corruption that reaches the highest levels of power.",
        whyMatches:
          "The film draws directly from the California Water Wars and the Owens Valley aqueduct. Chinatown and downtown LA locations are central to the story's geography.",
        sourceLink: "https://en.wikipedia.org/wiki/Chinatown_(1974_film)",
        sourceTitle: "Wikipedia",
        author: "Robert Towne",
        yearPublished: "1974",
        popularity: 92,
        externalId: "la-chinatown-water",
      },
      {
        id: "story-la-long-goodbye",
        title: "The Long Goodbye",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Laurel Canyon, Los Angeles, CA",
        localArea: "Laurel Canyon / Hollywood Hills",
        latitude: 34.0900,
        longitude: -118.3617,
        summary:
          "Raymond Chandler's farewell to Philip Marlowe finds the private detective drawn into a web of murder, wealth, and betrayal stretching from the canyons of Hollywood to the beach communities of Malibu. The novel captures postwar LA's glamour and moral rot.",
        whyMatches:
          "Chandler based Marlowe's office and haunts on real Hollywood and West LA neighborhoods. Laurel Canyon's winding roads feature prominently as Marlowe navigates the case.",
        sourceLink: "https://en.wikipedia.org/wiki/The_Long_Goodbye_(novel)",
        sourceTitle: "Wikipedia",
        author: "Raymond Chandler",
        yearPublished: "1953",
        popularity: 87,
        externalId: "la-long-goodbye",
      },
      {
        id: "story-la-confidential",
        title: "L.A. Confidential",
        category: "true_crime",
        sourceType: "Novel",
        placeName: "West Hollywood, Los Angeles, CA",
        localArea: "West Hollywood",
        latitude: 34.0928,
        longitude: -118.3287,
        summary:
          "James Ellroy's sprawling crime novel set in 1950s Los Angeles follows three LAPD detectives whose intertwining investigations expose a corrupt network of vice, murder, and celebrity scandal. Inspired by real LAPD corruption scandals of the era.",
        whyMatches:
          "Ellroy modeled the novel on real LAPD cases and West Hollywood's Sunset Strip, which was notorious in the 1950s for gangster activity and corrupt police operations.",
        sourceLink: "https://en.wikipedia.org/wiki/L.A._Confidential_(novel)",
        sourceTitle: "Wikipedia",
        author: "James Ellroy",
        yearPublished: "1990",
        popularity: 88,
        externalId: "la-confidential-ellroy",
      },
      {
        id: "story-la-black-dahlia",
        title: "The Black Dahlia Murder",
        category: "true_crime",
        sourceType: "Historical Crime",
        placeName: "Leimert Park, Los Angeles, CA",
        localArea: "Leimert Park",
        latitude: 33.9897,
        longitude: -118.3393,
        summary:
          "On January 15, 1947, the body of Elizabeth Short was found brutally murdered and bisected at a vacant lot in Leimert Park. The case became one of America's most notorious unsolved murders, spawning decades of investigation and countless books and films.",
        whyMatches:
          "The body was discovered at Norton Avenue and 39th Street in Leimert Park. Nearby Crenshaw District haunts frequented by Short are real LA landmarks tied to the case.",
        sourceLink: "https://en.wikipedia.org/wiki/Black_Dahlia",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1947",
        popularity: 90,
        externalId: "la-black-dahlia",
      },
      {
        id: "story-la-day-locust",
        title: "The Day of the Locust",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Hollywood, Los Angeles, CA",
        localArea: "Hollywood",
        latitude: 34.1016,
        longitude: -118.3267,
        summary:
          "Nathanael West's savage satire portrays the desperate dreamers and broken migrants who come to Hollywood seeking fame, only to find degradation and violence. The novel culminates in a riot outside a movie premiere.",
        whyMatches:
          "West worked as a screenwriter and based the novel on Hollywood's real back-lot culture and the dispossessed migrants living in the rooming houses along Cahuenga Boulevard.",
        sourceLink:
          "https://en.wikipedia.org/wiki/The_Day_of_the_Locust_(novel)",
        sourceTitle: "Wikipedia",
        author: "Nathanael West",
        yearPublished: "1939",
        popularity: 75,
        externalId: "la-day-locust",
      },
      {
        id: "story-la-manson-cielo",
        title: "Charles Manson and Cielo Drive",
        category: "true_crime",
        sourceType: "Historical Crime",
        placeName: "Benedict Canyon, Los Angeles, CA",
        localArea: "Benedict Canyon",
        latitude: 34.1156,
        longitude: -118.4095,
        summary:
          "On the night of August 8–9, 1969, members of the Manson Family murdered actress Sharon Tate and four others at 10050 Cielo Drive in Benedict Canyon. The killings marked the end of the 1960s counterculture era and shocked the nation.",
        whyMatches:
          "Cielo Drive in Benedict Canyon, Beverly Hills is the real location of the murders. The original house was demolished but the street and canyon remain.",
        sourceLink: "https://en.wikipedia.org/wiki/Tate_murders",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1969",
        popularity: 85,
        externalId: "la-manson-cielo",
      },
      {
        id: "story-la-ask-dust",
        title: "Ask the Dust",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Bunker Hill, Los Angeles, CA",
        localArea: "Bunker Hill",
        latitude: 34.0484,
        longitude: -118.2575,
        summary:
          "John Fante's semi-autobiographical novel follows Arturo Bandini, a young Italian-American writer surviving in the Bunker Hill neighborhood of Depression-era LA. The novel captures the city's underside: poverty, failed dreams, and the relentless California sun.",
        whyMatches:
          "Fante lived on Bunker Hill and worked in LA during the 1930s. The Angels Flight funicular railway and the Bradbury Building neighborhood serve as real backdrop for Bandini's world.",
        sourceLink: "https://en.wikipedia.org/wiki/Ask_the_Dust",
        sourceTitle: "Wikipedia",
        author: "John Fante",
        yearPublished: "1939",
        popularity: 79,
        externalId: "la-ask-dust",
      },

      // ── NEW YORK CITY ──
      {
        id: "story-nyc-great-gatsby",
        title: "The Great Gatsby",
        category: "fiction",
        sourceType: "Novel",
        placeName: "North Shore, Long Island, NY",
        localArea: "Long Island / Manhattan",
        latitude: 40.8001,
        longitude: -73.7277,
        summary:
          "F. Scott Fitzgerald's masterpiece set in the fictional towns of West Egg and East Egg on Long Island, capturing the decadence of the Jazz Age through narrator Nick Carraway and his enigmatic neighbor Jay Gatsby.",
        whyMatches:
          "The fictional West Egg and East Egg are based on Kings Point and Sands Point on Long Island's North Shore, where Fitzgerald attended lavish parties in the 1920s.",
        sourceLink: "https://www.gutenberg.org/ebooks/64317",
        sourceTitle: "Project Gutenberg",
        author: "F. Scott Fitzgerald",
        yearPublished: "1925",
        popularity: 95,
        externalId: "nyc-great-gatsby",
      },
      {
        id: "story-nyc-sleepy-hollow",
        title: "The Legend of Sleepy Hollow",
        category: "folklore",
        sourceType: "Short Story",
        placeName: "Sleepy Hollow, NY",
        localArea: "Sleepy Hollow",
        latitude: 41.0887,
        longitude: -73.8618,
        summary:
          "Washington Irving's iconic tale of schoolmaster Ichabod Crane's terrifying encounter with the Headless Horseman on a dark autumn night in the Dutch settlement of Tarry Town. The story cemented the Hudson Valley's haunted reputation.",
        whyMatches:
          "Set in the real village of Sleepy Hollow (formerly North Tarrytown). The Old Dutch Church and Sleepy Hollow Cemetery featured in the story still exist and are open to visitors.",
        sourceLink: "https://www.gutenberg.org/ebooks/41",
        sourceTitle: "Project Gutenberg",
        author: "Washington Irving",
        yearPublished: "1820",
        popularity: 88,
        externalId: "nyc-sleepy-hollow",
      },
      {
        id: "story-nyc-triangle-fire",
        title: "Triangle Shirtwaist Factory Fire",
        category: "history",
        sourceType: "Historical Event",
        placeName: "Greenwich Village, Manhattan, NY",
        localArea: "Greenwich Village",
        latitude: 40.7296,
        longitude: -74.0024,
        summary:
          "On March 25, 1911, a devastating fire at the Triangle Shirtwaist Factory in Manhattan killed 146 garment workers, most of them young immigrant women. The tragedy became a catalyst for labor reform and workplace safety legislation across America.",
        whyMatches:
          "The fire occurred at 23–29 Washington Place in Greenwich Village. The building, now the Brown Building at NYU, still stands as a National Historic Landmark.",
        sourceLink: "https://trianglefire.ilr.cornell.edu/",
        sourceTitle: "Cornell University ILR School",
        author: null,
        yearPublished: "1911",
        popularity: 82,
        externalId: "nyc-triangle-fire",
      },
      {
        id: "story-nyc-catcher-rye",
        title: "The Catcher in the Rye",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Upper West Side, Manhattan, NY",
        localArea: "Upper West Side",
        latitude: 40.7823,
        longitude: -73.9654,
        summary:
          "J.D. Salinger's iconic coming-of-age novel follows teenager Holden Caulfield wandering New York City over two days after being expelled from prep school, visiting real landmarks while grappling with alienation and loss.",
        whyMatches:
          "Holden walks across Central Park, visits the Museum of Natural History, checks into the Edmont Hotel (based on Hotel Pennsylvania), and watches the ducks at the Central Park Lagoon—all real NYC locations.",
        sourceLink: "https://en.wikipedia.org/wiki/The_Catcher_in_the_Rye",
        sourceTitle: "Wikipedia",
        author: "J.D. Salinger",
        yearPublished: "1951",
        popularity: 90,
        externalId: "nyc-catcher-rye",
      },
      {
        id: "story-nyc-bonfire-vanities",
        title: "The Bonfire of the Vanities",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Midtown Manhattan, NY",
        localArea: "Midtown Manhattan",
        latitude: 40.7580,
        longitude: -73.9855,
        summary:
          "Tom Wolfe's savage social satire follows bond trader Sherman McCoy as his accidental involvement in a Bronx hit-and-run unravels his privileged Manhattan world. The novel skewers 1980s Wall Street excess and racial inequality.",
        whyMatches:
          "Wolfe meticulously researched real NYC locations: the Bronx courthouses, Park Avenue apartments, and the Bronx expressway where McCoy's life falls apart.",
        sourceLink:
          "https://en.wikipedia.org/wiki/The_Bonfire_of_the_Vanities",
        sourceTitle: "Wikipedia",
        author: "Tom Wolfe",
        yearPublished: "1987",
        popularity: 83,
        externalId: "nyc-bonfire-vanities",
      },
      {
        id: "story-nyc-son-of-sam",
        title: "Son of Sam Murders",
        category: "true_crime",
        sourceType: "Historical Crime",
        placeName: "Yonkers / Bronx / Queens, NY",
        localArea: "Yonkers / Queens",
        latitude: 40.7282,
        longitude: -73.7949,
        summary:
          "Between 1976 and 1977, David Berkowitz terrorized New York City, killing six people and wounding seven in a series of seemingly random attacks. The city's summer of 1977 was defined by the manhunt, a major blackout, and the 'Summer of Sam.'",
        whyMatches:
          "Berkowitz's attacks spanned real NYC neighborhoods—Bronx, Queens, Brooklyn—and his capture in Yonkers is well-documented. Several shooting sites have become dark tourism destinations.",
        sourceLink: "https://en.wikipedia.org/wiki/David_Berkowitz",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1977",
        popularity: 80,
        externalId: "nyc-son-of-sam",
      },
      {
        id: "story-nyc-breakfast-tiffanys",
        title: "Breakfast at Tiffany's",
        category: "fiction",
        sourceType: "Novella",
        placeName: "Upper East Side, Manhattan, NY",
        localArea: "Upper East Side",
        latitude: 40.7689,
        longitude: -73.9654,
        summary:
          "Truman Capote's novella introduces Holly Golightly, the free-spirited socialite living in a Manhattan brownstone, longing for belonging while navigating New York's glamorous social scene. Tiffany's on Fifth Avenue represents her fantasy of safety.",
        whyMatches:
          "Holly's brownstone is based on 169 East 71st Street on the Upper East Side. Tiffany & Co. at Fifth Avenue and 57th Street remains a real and beloved NYC landmark.",
        sourceLink: "https://en.wikipedia.org/wiki/Breakfast_at_Tiffany%27s",
        sourceTitle: "Wikipedia",
        author: "Truman Capote",
        yearPublished: "1958",
        popularity: 86,
        externalId: "nyc-breakfast-tiffanys",
      },
      {
        id: "story-nyc-bell-jar",
        title: "The Bell Jar",
        category: "memoir",
        sourceType: "Novel",
        placeName: "Upper East Side, Manhattan, NY",
        localArea: "Upper East Side",
        latitude: 40.7764,
        longitude: -73.9557,
        summary:
          "Sylvia Plath's semi-autobiographical novel follows Esther Greenwood's summer internship at a New York magazine and her subsequent mental health crisis. A raw and unflinching portrayal of depression and ambition in 1950s America.",
        whyMatches:
          "Much of the novel is set at the Barbizon Hotel for Women (now The Melrose Hotel) on East 63rd Street, where Plath herself stayed during her Mademoiselle guest editorship.",
        sourceLink: "https://en.wikipedia.org/wiki/The_Bell_Jar",
        sourceTitle: "Wikipedia",
        author: "Sylvia Plath",
        yearPublished: "1963",
        popularity: 87,
        externalId: "nyc-bell-jar",
      },
      {
        id: "story-nyc-tree-brooklyn",
        title: "A Tree Grows in Brooklyn",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Williamsburg, Brooklyn, NY",
        localArea: "Williamsburg",
        latitude: 40.7081,
        longitude: -73.9571,
        summary:
          "Betty Smith's beloved coming-of-age novel follows Francie Nolan growing up in a Williamsburg tenement, capturing the struggles and joys of immigrant working-class life in early 20th-century Brooklyn with tenderness and honesty.",
        whyMatches:
          "Set in Williamsburg, Brooklyn, the novel draws from Smith's own childhood there. Many streets, shops, and landmarks described—including the library on Grand Street—are real.",
        sourceLink:
          "https://en.wikipedia.org/wiki/A_Tree_Grows_in_Brooklyn_(novel)",
        sourceTitle: "Wikipedia",
        author: "Betty Smith",
        yearPublished: "1943",
        popularity: 85,
        externalId: "nyc-tree-brooklyn",
      },

      // ── SAVANNAH, GEORGIA ──
      {
        id: "story-sav-midnight-garden",
        title: "Midnight in the Garden of Good and Evil",
        category: "true_crime",
        sourceType: "Book",
        placeName: "Mercer-Williams House, Savannah, GA",
        localArea: "Monterey Square",
        latitude: 32.0765,
        longitude: -81.0923,
        summary:
          "John Berendt's bestselling account of antiques dealer Jim Williams's shooting of Danny Hansford at Savannah's Mercer House, woven together with the city's eccentric characters, Spanish moss, and gothic atmosphere across four trials.",
        whyMatches:
          "The Mercer-Williams House at 429 Bull Street is a real Savannah landmark, now a museum. Bonaventure Cemetery and other key locations from the book remain popular visitor destinations.",
        sourceLink:
          "https://en.wikipedia.org/wiki/Midnight_in_the_Garden_of_Good_and_Evil",
        sourceTitle: "Wikipedia",
        author: "John Berendt",
        yearPublished: "1994",
        popularity: 86,
        externalId: "sav-midnight-garden",
      },
      {
        id: "story-sav-forrest-gump",
        title: "Forrest Gump: The Savannah Connection",
        category: "fiction",
        sourceType: "Novel / Film",
        placeName: "Chippewa Square, Savannah, GA",
        localArea: "Chippewa Square",
        latitude: 32.0752,
        longitude: -81.0915,
        summary:
          "While Winston Groom's novel and Robert Zemeckis's film span America, the iconic bench scenes were filmed in Savannah's Chippewa Square—now one of America's most photographed film locations—where Forrest shares his life story with strangers.",
        whyMatches:
          "The bench scenes were filmed at Chippewa Square in Savannah's historic district. The actual bench used in the film is displayed at the Savannah History Museum nearby.",
        sourceLink: "https://en.wikipedia.org/wiki/Forrest_Gump",
        sourceTitle: "Wikipedia",
        author: "Winston Groom",
        yearPublished: "1986",
        popularity: 88,
        externalId: "sav-forrest-gump",
      },
      {
        id: "story-sav-sorrel-weed",
        title: "The Ghost of the Sorrel Weed House",
        category: "folklore",
        sourceType: "Legend",
        placeName: "Sorrel Weed House, Savannah, GA",
        localArea: "Madison Square",
        latitude: 32.0797,
        longitude: -81.0941,
        summary:
          "Built in 1840, the Sorrel Weed House is considered one of Savannah's most haunted buildings. Legends tell of the tragic deaths of two women on the property and the presence of enslaved spirits. Ghost hunters have documented unexplained phenomena for decades.",
        whyMatches:
          "The Sorrel Weed House at 6 West Harris Street is a real antebellum mansion at Madison Square. Ghost tours regularly visit the site, which offers its own paranormal investigations.",
        sourceLink: "https://en.wikipedia.org/wiki/Sorrel%E2%80%93Weed_House",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: null,
        popularity: 72,
        externalId: "sav-sorrel-weed",
      },
      {
        id: "story-sav-pirates",
        title: "The Pirates of Savannah",
        category: "history",
        sourceType: "Historical Account",
        placeName: "River Street, Savannah, GA",
        localArea: "River Street",
        latitude: 32.0808,
        longitude: -81.0887,
        summary:
          "In the early 18th century, Savannah's waterfront was a haven for pirates operating off the Georgia and Carolina coasts. The city's location made it a critical port for trade—and for piracy—with figures like Blackbeard known to have operated in these waters.",
        whyMatches:
          "River Street and the Savannah harbor are the real sites where pirate vessels docked and illicit trade flourished. Fort Jackson nearby defended against maritime attacks.",
        sourceLink:
          "https://en.wikipedia.org/wiki/Blackbeard#Carolina_and_Virginia_campaigns",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1718",
        popularity: 68,
        externalId: "sav-pirates",
      },
      {
        id: "story-sav-bonaventure",
        title: "Bonaventure Cemetery: Stories in Stone",
        category: "history",
        sourceType: "Historical Place",
        placeName: "Bonaventure Cemetery, Savannah, GA",
        localArea: "Thunderbolt / East Savannah",
        latitude: 32.0459,
        longitude: -81.0413,
        summary:
          "Established in 1846, Bonaventure Cemetery on the Wilmington River is one of America's most hauntingly beautiful burial grounds. Famous for its live oaks draped in Spanish moss and the grave of poet Conrad Aiken, it was immortalized in 'Midnight in the Garden of Good and Evil.'",
        whyMatches:
          "Bonaventure Cemetery is a real, active cemetery open to visitors. The statue 'Bird Girl,' originally photographed here for the 'Midnight' book cover, became one of Savannah's most iconic images.",
        sourceLink: "https://en.wikipedia.org/wiki/Bonaventure_Cemetery",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1846",
        popularity: 77,
        externalId: "sav-bonaventure",
      },

      // ── SALEM, MASSACHUSETTS ──
      {
        id: "story-salem-crucible",
        title: "The Crucible",
        category: "history",
        sourceType: "Play",
        placeName: "Salem, Massachusetts",
        localArea: "Salem Village",
        latitude: 42.5195,
        longitude: -70.8967,
        summary:
          "Arthur Miller's dramatic masterpiece depicts the Salem witch trials of 1692, when mass hysteria gripped colonial Massachusetts and led to the execution of twenty people and the imprisonment of hundreds accused of witchcraft.",
        whyMatches:
          "Based on the actual Salem witch trials in Salem Village (now Danvers) and Salem Town. The Salem Witch Trials Memorial on Charter Street still honors the victims today.",
        sourceLink: "https://www.nps.gov/nr/travel/essex/sal.htm",
        sourceTitle: "National Park Service",
        author: "Arthur Miller",
        yearPublished: "1953",
        popularity: 91,
        externalId: "salem-crucible",
      },
      {
        id: "story-salem-seven-gables",
        title: "The House of the Seven Gables",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Derby Street, Salem, MA",
        localArea: "Derby Street",
        latitude: 42.5189,
        longitude: -70.8924,
        summary:
          "Nathaniel Hawthorne's gothic novel traces the decline of the proud Pyncheon family haunted by an ancestral curse stemming from a wrongful execution during the Salem witch trials, set in a brooding seven-gabled mansion by the sea.",
        whyMatches:
          "The novel is set in a real mansion at 115 Derby Street in Salem that Hawthorne visited as a child. The House of the Seven Gables still stands and operates as a museum.",
        sourceLink: "https://en.wikipedia.org/wiki/The_House_of_the_Seven_Gables",
        sourceTitle: "Wikipedia",
        author: "Nathaniel Hawthorne",
        yearPublished: "1851",
        popularity: 80,
        externalId: "salem-seven-gables",
      },
      {
        id: "story-salem-witch-trials",
        title: "The Salem Witch Trials",
        category: "history",
        sourceType: "Historical Event",
        placeName: "Salem, Massachusetts",
        localArea: "Salem Town",
        latitude: 42.5233,
        longitude: -70.8982,
        summary:
          "Beginning in early 1692, a wave of witchcraft accusations in colonial Salem led to the arrest of over 150 people, the execution of 20, and the death of five more in prison. The trials remain America's most infamous episode of mass hysteria and injustice.",
        whyMatches:
          "The trials took place in the real Salem courthouse, homes, and fields of Salem Village and Salem Town. Proctor's Ledge, identified as the execution site in 2016, now has a memorial.",
        sourceLink: "https://en.wikipedia.org/wiki/Salem_witch_trials",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1692",
        popularity: 93,
        externalId: "salem-witch-trials",
      },
      {
        id: "story-salem-devils-snare",
        title: "In the Devil's Snare",
        category: "history",
        sourceType: "Nonfiction Book",
        placeName: "Danvers (Salem Village), MA",
        localArea: "Danvers",
        latitude: 42.5674,
        longitude: -70.9495,
        summary:
          "Mary Beth Norton's scholarly examination of the Salem witch trials argues the crisis was shaped by the trauma of the Indian Wars on the Maine frontier. Survivors and refugees flooded Salem, bringing terror that found an outlet in witchcraft accusations.",
        whyMatches:
          "Norton's research centers on the original Salem Village—now Danvers—and the real homes and farms of the accusers and accused. Salem Village Parsonage archaeological site is open to visitors.",
        sourceLink:
          "https://en.wikipedia.org/wiki/In_the_Devil%27s_Snare_(book)",
        sourceTitle: "Wikipedia",
        author: "Mary Beth Norton",
        yearPublished: "2002",
        popularity: 70,
        externalId: "salem-devils-snare",
      },
      {
        id: "story-salem-witch-pond",
        title: "The Witch of Blackbird Pond",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Wetherfield, CT / Salem area",
        localArea: "Connecticut River Valley",
        latitude: 42.5150,
        longitude: -70.9020,
        summary:
          "Elizabeth George Speare's Newbery Medal novel follows Kit Tyler, who arrives in Puritan Connecticut from Barbados and befriends a suspected witch living near Blackbird Pond. Her friendship puts her own life at risk as witch hysteria sweeps the community.",
        whyMatches:
          "Set during the same Puritan witch-panic era as the Salem trials and based on actual colonial Connecticut towns. The novel won the Newbery Medal for its authentic historical portrayal.",
        sourceLink:
          "https://en.wikipedia.org/wiki/The_Witch_of_Blackbird_Pond",
        sourceTitle: "Wikipedia",
        author: "Elizabeth George Speare",
        yearPublished: "1958",
        popularity: 74,
        externalId: "salem-witch-pond",
      },

      // ── NEW ORLEANS, LOUISIANA ──
      {
        id: "story-nola-interview-vampire",
        title: "Interview with the Vampire",
        category: "fiction",
        sourceType: "Novel",
        placeName: "French Quarter, New Orleans, LA",
        localArea: "French Quarter",
        latitude: 29.9253,
        longitude: -90.0903,
        summary:
          "Anne Rice's gothic novel introduces Louis de Pointe du Lac, a vampire recounting centuries of existence beginning in 18th-century New Orleans, where he and Lestat prey on the city's inhabitants amid its candlelit streets and plantation grandeur.",
        whyMatches:
          "Rice set the novel in real New Orleans neighborhoods—the French Quarter and Garden District—drawing on her own childhood in the city. Her former home at 1239 First Street in the Garden District became a pilgrimage site.",
        sourceLink: "https://en.wikipedia.org/wiki/Interview_with_the_Vampire",
        sourceTitle: "Wikipedia",
        author: "Anne Rice",
        yearPublished: "1976",
        popularity: 88,
        externalId: "nola-interview-vampire",
      },
      {
        id: "story-nola-confederacy-dunces",
        title: "A Confederacy of Dunces",
        category: "fiction",
        sourceType: "Novel",
        placeName: "Canal Street, New Orleans, LA",
        localArea: "Canal Street / French Quarter",
        latitude: 29.9584,
        longitude: -90.0644,
        summary:
          "John Kennedy Toole's Pulitzer Prize-winning comic masterpiece follows Ignatius J. Reilly, a slovenly but brilliant misanthrope who blunders through a series of New Orleans misadventures. Published posthumously, it became one of the great American regional novels.",
        whyMatches:
          "Every location in the novel is a real New Orleans place—the D.H. Holmes department store at Canal and Bourbon, the hotdog cart in the French Quarter, and the Levy Pants factory. A bronze statue of Ignatius now stands at Canal Street.",
        sourceLink: "https://en.wikipedia.org/wiki/A_Confederacy_of_Dunces",
        sourceTitle: "Wikipedia",
        author: "John Kennedy Toole",
        yearPublished: "1980",
        popularity: 87,
        externalId: "nola-confederacy-dunces",
      },
      {
        id: "story-nola-marie-laveau",
        title: "Marie Laveau: The Voodoo Queen",
        category: "folklore",
        sourceType: "Historical Legend",
        placeName: "St. Louis Cemetery No. 1, New Orleans, LA",
        localArea: "Tremé",
        latitude: 29.9624,
        longitude: -90.0668,
        summary:
          "Marie Laveau, the 'Voodoo Queen of New Orleans,' was a free woman of color who dominated the city's spiritual and social life from the 1820s through the 1870s. Her tomb in St. Louis Cemetery No. 1 remains one of the most visited graves in America.",
        whyMatches:
          "Laveau lived and practiced in the Tremé neighborhood. Her alleged tomb in St. Louis Cemetery No. 1 on Basin Street is a real site where visitors still leave offerings and mark XXX on the wall.",
        sourceLink: "https://en.wikipedia.org/wiki/Marie_Laveau",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: null,
        popularity: 82,
        externalId: "nola-marie-laveau",
      },
      {
        id: "story-nola-axeman",
        title: "The Axeman of New Orleans",
        category: "true_crime",
        sourceType: "Historical Crime",
        placeName: "New Orleans, Louisiana",
        localArea: "Mid-City / Uptown",
        latitude: 29.9627,
        longitude: -90.0619,
        summary:
          "Between 1918 and 1919, a mysterious serial killer stalked New Orleans, attacking victims (mostly Italian grocers and their families) with a razor-sharp axe. The Axeman sent a letter to newspapers demanding jazz be played on a specific night—and the city obliged.",
        whyMatches:
          "The Axeman's attacks occurred throughout real New Orleans neighborhoods. Several attack sites on Magnolia Street, Upperline, and Dorgenois Street still exist in the city.",
        sourceLink: "https://en.wikipedia.org/wiki/Axeman_of_New_Orleans",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1919",
        popularity: 79,
        externalId: "nola-axeman",
      },
      {
        id: "story-nola-streetcar-desire",
        title: "A Streetcar Named Desire",
        category: "fiction",
        sourceType: "Play",
        placeName: "French Quarter, New Orleans, LA",
        localArea: "Elysian Fields",
        latitude: 29.9598,
        longitude: -90.0554,
        summary:
          "Tennessee Williams's Pulitzer Prize-winning play follows Blanche DuBois as she arrives at her sister Stella's cramped apartment on Elysian Fields Avenue in New Orleans, where her fragile illusions collide with the brutal reality of Stanley Kowalski.",
        whyMatches:
          "Williams set the play in a real New Orleans neighborhood. Elysian Fields Avenue still exists, and the play was partly inspired by the city's French Quarter rooming houses where Williams himself lived.",
        sourceLink: "https://en.wikipedia.org/wiki/A_Streetcar_Named_Desire_(play)",
        sourceTitle: "Wikipedia",
        author: "Tennessee Williams",
        yearPublished: "1947",
        popularity: 89,
        externalId: "nola-streetcar-desire",
      },
      {
        id: "story-nola-lalauries",
        title: "The LaLaurie Mansion Horrors",
        category: "true_crime",
        sourceType: "Historical Crime",
        placeName: "Royal Street, New Orleans, LA",
        localArea: "French Quarter",
        latitude: 29.9577,
        longitude: -90.0644,
        summary:
          "In 1834, a fire at the Royal Street mansion of socialite Delphine LaLaurie revealed a secret torture chamber where enslaved people had been subjected to horrific abuse. The scandal shocked even antebellum New Orleans and LaLaurie fled to France.",
        whyMatches:
          "The LaLaurie Mansion at 1140 Royal Street in the French Quarter is a real building, now a private residence. It is frequently cited as one of the most haunted locations in America.",
        sourceLink: "https://en.wikipedia.org/wiki/Delphine_LaLaurie",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1834",
        popularity: 83,
        externalId: "nola-lalauries",
      },
      {
        id: "story-nola-loup-garou",
        title: "The Loup-Garou of the Louisiana Bayou",
        category: "folklore",
        sourceType: "Legend",
        placeName: "Bayou St. John, New Orleans, LA",
        localArea: "Bayou St. John / Mid-City",
        latitude: 29.9808,
        longitude: -90.0830,
        summary:
          "The Loup-Garou (Louisiana werewolf) is a centuries-old French Creole legend that has haunted the bayous and swamps around New Orleans since colonial times. Unlike European werewolves, the Loup-Garou can be a curse passed between people, feared by Cajun and Creole communities.",
        whyMatches:
          "The legend is rooted in the real bayous and wetlands around New Orleans. Bayou St. John was a known gathering place for Voodoo ceremonies and the setting of many supernatural tales.",
        sourceLink: "https://en.wikipedia.org/wiki/Rougarou",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: null,
        popularity: 71,
        externalId: "nola-loup-garou",
      },

      // ── CHICAGO, ILLINOIS ──
      {
        id: "story-chi-devil-white-city",
        title: "The Devil in the White City",
        category: "nonfiction",
        sourceType: "Book",
        placeName: "Jackson Park, Chicago, IL",
        localArea: "Jackson Park / Hyde Park",
        latitude: 41.7817,
        longitude: -87.5792,
        summary:
          "Erik Larson's dual narrative interweaves architect Daniel Burnham's creation of the 1893 World's Columbian Exposition with serial killer H.H. Holmes, who operated a murder hotel in the fair's shadow, preying on visitors to the city.",
        whyMatches:
          "The World's Fair took place in real Jackson Park. Holmes's 'Murder Castle' at 63rd and Wallace Streets—while demolished—was a real Chicago building. The Museum of Science and Industry occupies one of the fair's original buildings.",
        sourceLink:
          "https://en.wikipedia.org/wiki/The_Devil_in_the_White_City",
        sourceTitle: "Wikipedia",
        author: "Erik Larson",
        yearPublished: "2003",
        popularity: 91,
        externalId: "chi-devil-white-city",
      },
      {
        id: "story-chi-the-jungle",
        title: "The Jungle",
        category: "nonfiction",
        sourceType: "Novel",
        placeName: "Union Stock Yards, Chicago, IL",
        localArea: "Bridgeport / Back of the Yards",
        latitude: 41.8104,
        longitude: -87.6566,
        summary:
          "Upton Sinclair's muckraking novel exposing the horrifying conditions in Chicago's meatpacking industry follows Lithuanian immigrant Jurgis Rudkus. Its revelations led directly to the Pure Food and Drug Act of 1906 and transformed food safety regulation.",
        whyMatches:
          "Sinclair spent seven weeks undercover in the Union Stock Yards at Exchange Avenue in Chicago. The yards are gone but the Stock Yard Gate at Exchange Avenue still stands as a Chicago landmark.",
        sourceLink: "https://en.wikipedia.org/wiki/The_Jungle_(Sinclair_novel)",
        sourceTitle: "Wikipedia",
        author: "Upton Sinclair",
        yearPublished: "1906",
        popularity: 84,
        externalId: "chi-the-jungle",
      },
      {
        id: "story-chi-native-son",
        title: "Native Son",
        category: "fiction",
        sourceType: "Novel",
        placeName: "South Side, Chicago, IL",
        localArea: "Bronzeville / South Side",
        latitude: 41.8107,
        longitude: -87.6089,
        summary:
          "Richard Wright's groundbreaking protest novel follows Bigger Thomas, a young Black man trapped by poverty and racism on Chicago's South Side, whose life spirals toward tragedy after he accidentally kills the daughter of his wealthy white employer.",
        whyMatches:
          "Wright lived on the South Side of Chicago during the Great Migration and based the novel's geography on real neighborhoods—Bronzeville, the Dalton mansion area—and the Chicago housing conditions he witnessed.",
        sourceLink: "https://en.wikipedia.org/wiki/Native_Son",
        sourceTitle: "Wikipedia",
        author: "Richard Wright",
        yearPublished: "1940",
        popularity: 86,
        externalId: "chi-native-son",
      },
      {
        id: "story-chi-al-capone",
        title: "Al Capone's Chicago",
        category: "true_crime",
        sourceType: "Historical Account",
        placeName: "Lexington Hotel, Chicago, IL",
        localArea: "South Loop",
        latitude: 41.8670,
        longitude: -87.6213,
        summary:
          "Al Capone ruled Chicago's criminal empire from the 1920s to the early 1930s, running bootlegging operations, brothels, and gambling dens. His legendary headquarters at the Lexington Hotel became the symbol of Prohibition-era organized crime in America.",
        whyMatches:
          "Capone operated from the real Lexington Hotel at 2135 South Michigan Avenue. The St. Valentine's Day Massacre garage at 2122 North Clark Street was a real crime scene; a historical marker now stands there.",
        sourceLink: "https://en.wikipedia.org/wiki/Al_Capone",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1929",
        popularity: 88,
        externalId: "chi-al-capone",
      },
      {
        id: "story-chi-great-fire",
        title: "The Chicago Fire and Mrs. O'Leary's Cow",
        category: "history",
        sourceType: "Historical Event",
        placeName: "DeKoven Street, Chicago, IL",
        localArea: "Pilsen",
        latitude: 41.8594,
        longitude: -87.6525,
        summary:
          "The Great Chicago Fire of October 8–10, 1871 burned for two days, destroying 3.3 square miles of the city and leaving 100,000 people homeless. Legend blamed Catherine O'Leary's cow for kicking over a lantern, but the true origin remains unknown.",
        whyMatches:
          "The fire started near 137 DeKoven Street on the Near West Side. The Chicago Fire Academy now stands at the site where the blaze began, honoring the city's transformation through catastrophe.",
        sourceLink: "https://en.wikipedia.org/wiki/Great_Chicago_Fire",
        sourceTitle: "Wikipedia",
        author: null,
        yearPublished: "1871",
        popularity: 85,
        externalId: "chi-great-fire",
      },
      {
        id: "story-chi-raisin-sun",
        title: "A Raisin in the Sun",
        category: "fiction",
        sourceType: "Play",
        placeName: "Woodlawn, Chicago, IL",
        localArea: "Woodlawn / South Side",
        latitude: 41.7745,
        longitude: -87.5997,
        summary:
          "Lorraine Hansberry's landmark play follows the Younger family, a Black family navigating poverty, dreams, and racism as they consider using life insurance money to move to a white Chicago neighborhood in the 1950s.",
        whyMatches:
          "Hansberry based the play on her own family's experience when her father purchased a home in the all-white Woodlawn neighborhood and faced legal challenges. The play is autobiographical.",
        sourceLink: "https://en.wikipedia.org/wiki/A_Raisin_in_the_Sun",
        sourceTitle: "Wikipedia",
        author: "Lorraine Hansberry",
        yearPublished: "1959",
        popularity: 89,
        externalId: "chi-raisin-sun",
      },

      // ── OTHER / NATIONAL ──
      {
        id: "story-co-the-shining",
        title: "The Shining",
        category: "fiction",
        sourceType: "Novel",
        placeName: "The Stanley Hotel, Estes Park, CO",
        localArea: "Estes Park",
        latitude: 40.3774,
        longitude: -105.5219,
        summary:
          "Stephen King's terrifying tale of Jack Torrance, who becomes winter caretaker of the isolated Overlook Hotel with his family, only to be driven to murderous madness by the hotel's malevolent supernatural forces.",
        whyMatches:
          "Inspired by King's stay at The Stanley Hotel in Estes Park, Colorado. The hotel's eerie atmosphere directly influenced the fictional Overlook Hotel. Room 217 at The Stanley is still famously 'haunted.'",
        sourceLink: "https://www.stanleyhotel.com/",
        sourceTitle: "The Stanley Hotel",
        author: "Stephen King",
        yearPublished: "1977",
        popularity: 93,
        externalId: "co-the-shining",
      },
      {
        id: "story-ks-in-cold-blood",
        title: "In Cold Blood",
        category: "true_crime",
        sourceType: "Book",
        placeName: "Holcomb, Kansas",
        localArea: "Holcomb",
        latitude: 37.9889,
        longitude: -100.9837,
        summary:
          "Truman Capote's groundbreaking nonfiction novel details the 1959 murder of the Clutter family in rural Holcomb, Kansas, and the investigation that led to the capture and execution of Richard Hickock and Perry Smith.",
        whyMatches:
          "The murders took place at the real Clutter family farmhouse in Holcomb, Kansas. Capote spent years in the community researching the book, which pioneered nonfiction crime writing.",
        sourceLink: "https://en.wikipedia.org/wiki/In_Cold_Blood",
        sourceTitle: "Wikipedia",
        author: "Truman Capote",
        yearPublished: "1966",
        popularity: 90,
        externalId: "ks-in-cold-blood",
      },
      {
        id: "story-nm-la-llorona",
        title: "La Llorona of the Rio Grande",
        category: "folklore",
        sourceType: "Legend",
        placeName: "Santa Fe, New Mexico",
        localArea: "Santa Fe River / Acequia",
        latitude: 35.6870,
        longitude: -105.9378,
        summary:
          "The centuries-old legend of the Weeping Woman who drowned her children in the river and now wanders waterways crying 'Ay, mis hijos!' is one of the most enduring tales in Southwestern culture, predating Spanish colonization.",
        whyMatches:
          "Santa Fe's acequia system and the Santa Fe River are among the most famous settings for the legend. The story blends indigenous and colonial traditions and remains widely told in New Mexico.",
        sourceLink: "https://www.legendsofamerica.com/la-llorona/",
        sourceTitle: "Legends of America",
        author: null,
        yearPublished: null,
        popularity: 76,
        externalId: "nm-la-llorona",
      },
      {
        id: "story-ca-winchester-house",
        title: "Winchester Mystery House",
        category: "folklore",
        sourceType: "Legend",
        placeName: "San Jose, California",
        localArea: "West San Jose",
        latitude: 37.3184,
        longitude: -121.9511,
        summary:
          "Sarah Winchester, widow of the rifle magnate, believed she was haunted by the ghosts of those killed by Winchester rifles and built her sprawling 160-room mansion continuously for 38 years, creating a maze of stairs to nowhere and doors opening to walls.",
        whyMatches:
          "The Winchester Mystery House at 525 South Winchester Boulevard in San Jose is a real, visitable landmark and one of America's most famous haunted attractions.",
        sourceLink: "https://www.winchestermysteryhouse.com/",
        sourceTitle: "Winchester Mystery House",
        author: null,
        yearPublished: "1884",
        popularity: 78,
        externalId: "ca-winchester-house",
      },
    ],
  });

  // Build a lookup from externalId -> story id
  const storyByExternalId = new Map(stories.map((s) => [s.externalId, s.id]));

  const sid = (externalId: string): string => {
    const id = storyByExternalId.get(externalId);
    if (!id) throw new Error(`No story with externalId: ${externalId}`);
    return id;
  };

  // ── STORY TRAILS ──
  await prisma.storyTrail.createMany({
    data: [
      {
        id: "trail-haunted",
        title: "Haunted Places",
        description:
          "Spine-tingling stories of ghosts, hauntings, and the supernatural across America",
        icon: "ghost",
        color: "#6B21A8",
      },
      {
        id: "trail-literary",
        title: "Literary Landmarks",
        description:
          "Walk in the footsteps of great authors and the characters they created",
        icon: "book-open",
        color: "#B45309",
      },
      {
        id: "trail-hidden",
        title: "Hidden History",
        description:
          "Forgotten events and untold stories that shaped communities",
        icon: "scroll",
        color: "#0F766E",
      },
      {
        id: "trail-crimes",
        title: "Crimes & Mysteries",
        description:
          "True crime stories and unsolved mysteries tied to specific locations",
        icon: "search",
        color: "#4338CA",
      },
      {
        id: "trail-southern-gothic",
        title: "Southern Gothic",
        description:
          "Dark, decadent, and deeply human stories from the American South",
        icon: "leaf",
        color: "#92400E",
      },
      {
        id: "trail-city-legends",
        title: "City Legends",
        description: "Urban folklore and street-level myths from America's great cities",
        icon: "building",
        color: "#DC2626",
      },
    ],
  });

  // ── TRAIL ITEMS ──
  await prisma.storyTrailItem.createMany({
    data: [
      // Haunted Places
      { trailId: "trail-haunted", storyId: sid("salem-witch-trials"), order: 0 },
      { trailId: "trail-haunted", storyId: sid("nola-lalauries"), order: 1 },
      { trailId: "trail-haunted", storyId: sid("sav-sorrel-weed"), order: 2 },
      { trailId: "trail-haunted", storyId: sid("co-the-shining"), order: 3 },
      { trailId: "trail-haunted", storyId: sid("ca-winchester-house"), order: 4 },
      { trailId: "trail-haunted", storyId: sid("nola-marie-laveau"), order: 5 },

      // Literary Landmarks
      { trailId: "trail-literary", storyId: sid("nyc-great-gatsby"), order: 0 },
      { trailId: "trail-literary", storyId: sid("nola-confederacy-dunces"), order: 1 },
      { trailId: "trail-literary", storyId: sid("chi-native-son"), order: 2 },
      { trailId: "trail-literary", storyId: sid("la-ask-dust"), order: 3 },
      { trailId: "trail-literary", storyId: sid("nyc-tree-brooklyn"), order: 4 },
      { trailId: "trail-literary", storyId: sid("salem-seven-gables"), order: 5 },

      // Hidden History
      { trailId: "trail-hidden", storyId: sid("nyc-triangle-fire"), order: 0 },
      { trailId: "trail-hidden", storyId: sid("la-chinatown-water"), order: 1 },
      { trailId: "trail-hidden", storyId: sid("chi-the-jungle"), order: 2 },
      { trailId: "trail-hidden", storyId: sid("chi-great-fire"), order: 3 },
      { trailId: "trail-hidden", storyId: sid("sav-pirates"), order: 4 },

      // Crimes & Mysteries
      { trailId: "trail-crimes", storyId: sid("ks-in-cold-blood"), order: 0 },
      { trailId: "trail-crimes", storyId: sid("sav-midnight-garden"), order: 1 },
      { trailId: "trail-crimes", storyId: sid("la-black-dahlia"), order: 2 },
      { trailId: "trail-crimes", storyId: sid("nola-axeman"), order: 3 },
      { trailId: "trail-crimes", storyId: sid("chi-al-capone"), order: 4 },
      { trailId: "trail-crimes", storyId: sid("la-manson-cielo"), order: 5 },
      { trailId: "trail-crimes", storyId: sid("nyc-son-of-sam"), order: 6 },

      // Southern Gothic
      { trailId: "trail-southern-gothic", storyId: sid("sav-midnight-garden"), order: 0 },
      { trailId: "trail-southern-gothic", storyId: sid("nola-interview-vampire"), order: 1 },
      { trailId: "trail-southern-gothic", storyId: sid("nola-streetcar-desire"), order: 2 },
      { trailId: "trail-southern-gothic", storyId: sid("chi-raisin-sun"), order: 3 },
      { trailId: "trail-southern-gothic", storyId: sid("sav-bonaventure"), order: 4 },
      { trailId: "trail-southern-gothic", storyId: sid("nola-lalauries"), order: 5 },

      // City Legends
      { trailId: "trail-city-legends", storyId: sid("nola-marie-laveau"), order: 0 },
      { trailId: "trail-city-legends", storyId: sid("nola-loup-garou"), order: 1 },
      { trailId: "trail-city-legends", storyId: sid("nyc-sleepy-hollow"), order: 2 },
      { trailId: "trail-city-legends", storyId: sid("nm-la-llorona"), order: 3 },
      { trailId: "trail-city-legends", storyId: sid("la-manson-cielo"), order: 4 },
    ],
  });

  console.log(`Seed complete! Created ${stories.length} stories and 6 trails.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
