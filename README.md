# LocalLore

Discover stories hidden in every place. LocalLore helps users find fiction, nonfiction, folklore, historical events, legends, memoirs, and true stories tied to real-world locations.

## Features

- **Multi-Source Discovery** - Live data from 6 sources: Google Books, Open Library, Wikipedia GeoSearch, Library of Congress, Chronicling America (historical newspapers 1770-1963), and DBpedia (linked open data)
- **Adaptive Story Search** - No radius selector needed. The app automatically expands its search area until it finds stories near you
- **GPS or Zip Code** - Search using your current GPS location or type in any zip code
- **Category Filters** - Filter by Fiction, Nonfiction, Folklore, True Crime, History, Memoir, Local Legends
- **Story Cards** - Card-based feed with title, category, source badge ("via Google Books"), distance, and summary
- **Story Trails** - Curated collections: Haunted Places, Literary Landmarks, Hidden History, Local Legends, Crimes & Mysteries
- **Seed Stories** - Preloaded quality stories across major US cities as a baseline
- **Save & Favorite** - Bookmark stories for later reading
- **Search History** - View and re-run previous searches
- **Email OTP Auth** - Passwordless sign-in via email verification code

## Architecture

### Mobile App (`/mobile`)
- Expo SDK 53 + React Native
- Expo Router (file-based navigation)
- NativeWind (Tailwind CSS)
- React Query + Zustand for state
- Better Auth (email OTP)
- **Design System** — Premium editorial, vintage map-inspired aesthetic:
  - Parchment/cream color palette (`src/lib/theme.ts`)
  - Playfair Display serif font for titles (`@expo-google-fonts/playfair-display`)
  - Warm, muted category color palette
  - Card shadows + elevated CTAs

### Backend (`/backend`)
- Bun + Hono web framework
- Prisma ORM (SQLite)
- Better Auth with Expo plugin
- Zod validation

### Backend Services
- **geocoding.ts** - Zip code/coords to lat/lng + place labels (neighborhood, city, county, state) via Nominatim; results cached in LocationCache
- **adaptiveSearch.ts** - DB-only fallback that expands search radius until results found
- **aggregator.ts** - Orchestrates all live sources in parallel, deduplicates, ranks, returns top results
- **sources/googleBooks.ts** - Google Books API connector; queries by city+category keywords; normalizes to NormalizedItem
- **sources/openLibrary.ts** - Open Library search connector; fetches place/time/person metadata and first-sentence hooks for richer narratives
- **sources/wikipedia.ts** - Wikipedia GeoSearch + text search; extracts narrative-rich excerpts; covers places not found by geo alone
- **sources/locSource.ts** - Library of Congress API connector; digitized primary source documents (manuscripts, photographs, reports)
- **sources/chroniclingAmerica.ts** - Chronicling America newspaper archive (1770–1963); historical accounts with OCR text extraction
- **sources/dbpedia.ts** - DBpedia SPARQL connector; linked open data for places/events/people tied to a city
- **sources/categoryUtils.ts** - Shared keyword-based category classifier
- **storySynthesis.ts** - Story quality filter + narrative enrichment; extracts compelling excerpts; enforces minimum richness threshold

### Data Pipeline (per search)
1. Resolve coordinates + extract place labels (city, county, state) via Nominatim with 7-day cache
2. Check SearchCache (24h TTL) — return cached results if hit
3. Fan out to 6 sources in parallel: Google Books, Open Library, Wikipedia, Library of Congress, Chronicling America, DBpedia
4. Normalize all results to shared NormalizedItem schema
5. Apply story synthesis + quality filtering (narrative richness threshold, minimum confidence)
6. Deduplicate by title+author across sources
7. Rank by confidence (35%) + proximity (30%) + content richness (20%) + source authority (15%)
8. Expand Wikipedia radius to 75km if fewer than 5 results pass quality gate
9. Upsert into StoryResult table; merge with existing seed data
10. Cache result IDs in SearchCache; return top results

### Database Tables
- **User, Session, Account, Verification** - Auth tables
- **Search** - User search history
- **StoryResult** - Story data with location + source metadata (sourceName, matchedLocation, confidenceScore)
- **SearchCache** - Cached search result IDs keyed by location + category (24h TTL)
- **LocationCache** - Cached geocoding results keyed by zip/coords (7-day TTL)
- **SavedStory** - User favorites
- **StoryTrail / StoryTrailItem** - Curated story collections

### Search API

`POST /api/search`

Accepts either GPS coordinates or a zip code:

```json
{ "latitude": 34.05, "longitude": -118.24, "category": "Fiction" }
{ "zipCode": "10001", "category": "History" }
```

Response includes an `expandedSearch: true` flag when the radius was automatically expanded to find results.

### Other API Endpoints
- `GET /api/stories/:id` - Get story detail
- `GET /api/saved` - Get saved stories (auth)
- `POST /api/saved` - Save a story (auth)
- `DELETE /api/saved/:storyId` - Unsave a story (auth)
- `POST /api/saved/check` - Check which stories are saved (auth)
- `GET /api/searches` - Get search history (auth)
- `DELETE /api/searches/:id` - Delete a search (auth)
- `GET /api/trails` - Get all story trails
- `GET /api/trails/:id` - Get trail detail

## App Screens
1. **Sign In** - Email input with LocalLore branding
2. **Verify OTP** - 6-digit code verification
3. **Explore** (Home tab) - Search bar with GPS/zip options, category chips, Story Trails carousel
4. **Results** - Search results with sort options; banner shown when search radius was expanded
5. **Story Detail** - Full story info, source link, save button
6. **Trail Detail** - Curated story collection with numbered list
7. **Saved** (tab) - Bookmarked stories
8. **History** (tab) - Recent searches with re-run and delete
9. **Profile** (tab) - User info, stats, sign out

## Design
- Dark warm theme (#1A1714 background, #C4956A gold accent)
- Premium editorial feel with literary inspiration
- Category-colored badges and gradients
- Animated card entrances with haptic feedback
