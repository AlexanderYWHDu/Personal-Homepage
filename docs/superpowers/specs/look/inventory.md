# Inventory for the new look

Reference for the builder of [the design](../2026-12-31-look-design.md). Written by readers of the code and screenshots on 2026-12-31, not by the owner. Line numbers are those of commit `b820a91`. **Where this disagrees with the design, the design wins.** Known to be overruled: the boarded pane in the workshop window, the oil lamp in the contemplation room (it is a candle lamp), west light reaching the wheel in the captain's room, wear on the straight edge of the stone shelf, a V-shaped wake, a rust streak above the hidden hull.

## Houses and lamps

FOUR HANDS, ONE LAMPLIGHTER.
Each house is a leftover from another decade, by another builder, put to a new use: a boarded-up bandstand (record shop), a leaning counting house (bookshop), a tiny picture house with a false front (screening room), a tin shed (workshop). They share no roof form, wall material or proportion.
Two things are identical on all four: the door (round brass pane, raised sill, as in shell.ts buildDoor) and the lamp. One person came after the four builders and fitted both. A first-time visitor sees only a mixed village with matching lamps. On a second visit it reads as a clue to the owner.

CONVENTIONS
- House scale stays about 0.7 of life size (door 0.68 x 1.45 m).
- Local axes as in shore.ts: front is -z, +x is LEFT on screen.
- No dates and no lettering on any house.

SMALLEST DETAIL THAT SURVIVES
Computed at 994x810 px. The finest brush in paint.ts lays strokes about 5 x 19 px.

| House | px per m | Smallest readable detail |
|---|---|---|
| Record shop | 40 | 0.13 m |
| Bookshop | 44 | 0.12 m |
| Screening room | 65 | 0.08 m |
| Workshop | 72 | 0.07 m |

Anything smaller only pays off with the oil filter off. Spend geometry on outline first, then big value patches, then relief.

LAYOUT CHANGES (HOMES)
- Record shop: x 3.1 to 2.8. Its eave now overlaps the screening room by about 9 px; this opens a strip of sky.
- Bookshop: x -3.2 to -3.0, and its lamp to post: 1 (west). Its lamp now touches the workshop roof. The record shop and bookshop lamps then stand either side of the swell like gateposts.
- Move the trees at (6.6, 20.5) and (-6.6, 20.2). They stand behind the screening room and workshop rooflines and spoil the outlines.

### record-shop

A low eight-sided bandstand that somebody closed in, under a bell-curved roof with a big fluted gramophone horn on top. Round, squat and symmetrical except for the horn. 2.7 m across the corners, eaves at 1.95 m, roof to 3.1 m, horn top about 3.9 m. The only curved roof and the only flower on the island.

- Plinth: octagon, 0.22 m high, 0.12 m proud, two worn steps under the door face.
- Body: octagon, circumradius 1.35, 1.73 m tall, one CORNER to the front, so two 1.04 m faces show. The round window is in the left one, the door in the right one, and the two catch different light.
- Eight corner posts 0.14 m square, 0.05 m proud: the old bandstand columns. A small curved bracket (0.3 m) at the top of each.
- Infill: vertical boards 0.17 m wide with random depth 0-0.03 m, a different batch on every face.
- Round window: glass 0.8 m, brass ring 0.09 thick, cross bars 0.05, set 0.1 m back, centred at 1.15 m. Eyebrow hood over it, 0.12 deep.
- Roof: LatheGeometry with 8 segments, flat shaded. Profile (radius, height above eaves): 1.55/0, 1.2/0.18, 0.75/0.55, 0.35/1.0, 0.14/1.15. A 0.05 m rolled seam on each ridge.
- Eave board 0.16 m deep, scalloped, two scallops missing on the right face.
- Horn: neck radius 0.06 to mouth radius 0.48, 0.95 m long, eight petals made the way Jazzy's are. Tilted up 30 degrees and turned 35 degrees to the right, so it opens over the swell. Two thin stays.

**Materials.** Boards in sea greens (#5f7f78, #6d8a7c, #4f6b69, #7f9484), one face never repainted and gone grey (#8a8878). Posts cream #cbbf9f. Roof zinc over old copper: #55706a, verdigris #7fa38f at the seams. Horn oxblood outside #7a3a30, brass-yellow throat #c79a4e.

**Wear.** Paint flaked off the lowest 0.35 m to silver wood in patches of 0.15-0.3 m. One roof panel replaced in rust-red tin. Verdigris runs 0.1 m wide down the eave board. One petal of the horn dented and patched. Moss on the right-hand roof faces.

**Dark and lit.** Dark: glass blue-black (#16242a) with one cold sky streak, horn throat dull. Lit: the disc of window glows pale yellow (#ffe3a0) with its cross in black, and the horn's throat takes a faint warm gradient, as if the light came up through it. It becomes a round eye and a lit flower.

### bookshop

The oldest and tallest: a narrow counting house in three storeys, each wider than the one below and each set slightly crooked, like a pile of books, under a very steep gable with a hoist beam at the peak. 2.0 m wide at the ground, 2.5 m at the top, 5.3 m high. The only house much taller than it is wide.

- Rubble plinth 2.1 x 2.1 x 0.3 m, bevelled blocks of 0.25-0.45 m.
- Storey 1: 2.0 wide, 0.3 to 2.1 m, yaw 0. Door on the left (x +0.55); the three windows on the right (x -0.02, -0.38, -0.74).
- The windows: 0.2 wide x 1.45 tall, sills at 0.55, set 0.12 back. Give them round tops and three raised horizontal bands each, so they read as book spines.
- Storey 2: 2.25 wide, 2.1 to 3.2 m, yaw +1.5 degrees, x offset +0.04. Overhangs the front by 0.18 m on five beam ends 0.12 m square. Two closed shutters 0.45 x 0.7.
- Storey 3: 2.5 wide, 3.2 to 3.55 m, yaw -2 degrees, x offset -0.03. This is the gable's base, with one small attic loophole, 0.25 m.
- Roof: rise 1.75 m, front overhang 0.35. Eaves 0.15 on the left and only 0.05 on the right, to stay clear of the workshop. Ridge sagging 0.1 m in the middle, made by displacing a 6-segment prism.
- Slates as 0.22 m courses, each a stepped strip with a ragged lower edge.
- Hoist beam 0.14 square and 0.6 m long out of the peak, with a rope and a crate 0.35 m hanging still, 0.4 m below.

**Materials.** Storey 1 brick under ochre limewash #a08d6c / #b89c6a, brick showing #7d4f3e. Upper storeys wide weatherboard, tarred brown #54443a below and sun-bleached ochre #a48c62 above. Door and shutters the deep blue of the room inside, #274a6b. Slate #34424c with odd ones #4b5a60.

**Wear.** Limewash fallen in map-shaped patches of 0.3-0.5 m, mostly low and round the door. A long white streak under the hoist beam. One shutter hanging 4 degrees off. Five slates gone, one course slipped. An iron tie-plate (0.25 m cross) holds storey 2 to its neighbour. Damp tide line at 0.5 m.

**Dark and lit.** Dark: three near-black slots, which make the front look shut. Lit: three tall pale-gold bars, and three bands of light on the grass, fanning out about 2 m, as the existing line says. Make the bands additive strips laid on ground(), 0.25 m wide, fading outwards. The attic loophole stays dark. It becomes three bright spines and three open pages.

### screening-room

A picture house too small for its own front: a wide stepped plaster facade with a tall rounded fin off-centre, and a plain low tin barrel roof hiding behind it. Facade 3.2 m wide, shoulders at 2.1, 2.45 and 2.8 m, fin to 3.5 m. The only wide, flat-topped, windowless outline.

- Facade: slab 0.3 m thick from an ExtrudeGeometry outline with a 0.03 bevel. Outer shoulders 2.1 m, next step 2.45 (0.45 m in), centre 2.8 (0.9 m in).
- Fin: 0.42 wide, 0.4 deep, from the top of the canopy to 3.5 m, half-round top, at x +0.75 (left). Three raised vertical ribs 0.08 wide.
- Body behind: 2.9 x 1.9 m, walls 1.8 m, barrel roof rising 0.5 m, on top a projection box 0.7 x 0.6 x 0.5 m with one small square port.
- Canopy: 2.1 x 0.16, projecting 0.6 m, rounded front corners of radius 0.25, held by two rods from the facade.
- The board: 1.9 x 0.42 m, standing on the canopy's front edge, with three empty letter rails and a 0.07 m frame. NOTHING on it.
- Round bulbs 0.07 m along the canopy edge, 0.16 m apart, three missing.
- Entrance recessed 0.35 m, door in the middle, wine-red curtain edge showing at one side. A blank poster frame each side, 0.45 x 0.7 m.
- Three horizontal grooves 0.06 m deep running the full width at 0.5, 0.65 and 0.8 m.

**Materials.** Plaster in faded wine and brick red #7a5450 / #8f5a50, bands in dirty cream #c4b08e. Exposed brick #8a5340. Canopy edge chrome gone dull #7d8587. Barrel roof tarred tin #39444a. Curtain #7d2231.

**Wear.** The sun rakes this wall, so give it real relief: plaster blown off in two areas (about 0.7 and 0.4 m) as 0.03 m recesses with brick inside. A crack stepping up from the door to the fin. Sooty runs under every ledge. Paler, clean plaster where two posters used to hang. One corner of a shoulder broken off. Canopy sagging 3 cm at the right.

**Dark and lit.** Dark: the board is yellowed bone (#c9bfa0), the bulbs dead grey, the recess black. Lit: the whole board glows evenly, still blank, with its rails as three thin dark lines; the bulbs come on, one of them flickering slowly (still in reduced motion); warm light falls from under the canopy onto the step and the red curtain. No light through any wall: this house shines only at its mouth. It becomes one bright blank rectangle.

### workshop

A low tin shed with two saw teeth for a roof, a kinked stovepipe on the outer side and a jointed crane arm of paired rods folded up over the door. 2.7 m wide, eaves 1.75 m, teeth to 2.6 m, pipe to 3.3 m. The only jagged roofline, and the lowest walls.

- Base: concrete blocks 0.4 x 0.2 m, up to 0.6 m, joints 0.02 m, bevelled.
- Walls: corrugated sheet from 0.6 to 1.75 m. Use a PlaneGeometry displaced by a sine with a 0.15 m wave and 0.035 m depth (a real wave would be too fine to see), sheets 0.75 m wide and overlapping.
- Roof: two teeth, each 1.35 m wide. In the front plane each profile is (0,0), (0.15,0.85), (1.35,0). Steep faces to the left, glazed, two bars each. The gable infill is flat dark panels. No overhang on the left side.
- Big window: six panes, 3 across and 2 up, 1.5 x 0.66 m overall, centre x -0.45, sill 0.9 m. Steel bars 0.07, 0.12 m deep, one pane replaced with board. A 0.3 m tin awning over it, bent at one corner.
- Door at x +0.75, orange rail above it carrying a sliding shutter pushed half open to the left.
- Stovepipe: x -0.95, radius 0.11, with a 15 degree kink at 2.6 m, three collars and a conical cap to 3.3 m.
- Crane: pivot at x +1.05, 1.9 m. Two pairs of rods, first 0.95 m up, then 0.75 m out to the front and right, spring at the elbow, hook with a coil of cable. The same drawing as Draft's arm.
- Along the front, a workbench plank on two trestles with a tyre and two offcuts.

**Materials.** Sheet in grey-white #8c9088 / #a7aaa0, galvanised blue-grey #74828a, one sheet reused from something orange #c0662f with its old paint running the wrong way. Blocks #8f8c82. Steel window blue-grey #3f5563. Pipe #3a3b3c.

**Wear.** Rust is the main colour event: #8a4a2a bleeding up from the sheet bottoms in uneven 0.2-0.35 m tongues, and down from bolts in runs 0.08 m wide. The runs splay slightly to both sides of vertical, a quiet hint that this wall does not always stand level. Soot halo at the pipe. Two sheets bowed out 0.04 m. Patches riveted on. Test-paint swatches in five greys beside the door, by somebody who couldn't decide.

**Dark and lit.** Dark: panes blue-black, the boarded one flat grey, roof glazing dull. Lit: five panes glow at slightly different strengths with bars in black, a square-shaded lamp in outline behind them, and the two steep roof faces give a cooler light (#ffe9c4) seen edge-on as bright slivers between the teeth. A thin wisp of smoke from the pipe, drifting only towards the shore. It becomes a grid of light under two lit teeth.

### Lamps

One design made four times by one hand, 2.6 m tall. The crowning ornament repeats the bow of the key hidden in that room: record, open book, film reel, eight-toothed gear. It is a decoration at first and makes sense once the key turns up.

BUILD (each lamp)
1. FOOT: two rough stones and a cast collar, octagonal, 0.3 m wide and 0.22 high, with four bolts.
2. POST: salvaged square timber, 0.12 m at the foot to 0.09 at the top, 2.0 m tall, edges bevelled 0.015, twisted 4 degrees over its height, leaning 1-2 degrees, a different way each time. Two iron straps. A cleat with three turns of rope at 1.0 m.
3. ARM: a flat iron swan-neck from the post top, 0.45 m out towards the path, 0.045 thick, with one scroll of radius 0.12 beneath.
4. ORNAMENT: flat 0.34 m cut-out, 0.05 thick, standing on the post top and facing the shore. Record: disc with a pale centre. Book: two leaves in a shallow V. Reel: five real holes. Gear: eight square teeth. About 14 px on the far pair and 24 on the near, so keep it bold.
5. LANTERN: hangs from the arm by a ring. Six-sided, 0.34 wide, 0.42 high, narrower at the bottom. Bars 0.035. Pagoda cap 0.46 wide in dark metal, vent knob, small drip point. One pane cracked or replaced by tin, a different one on each.

MATERIAL: bar and cap black-green #1a2529 with rust #7a4327 on lower edges. Post grey-brown #6b5b4a, paler on the weather side, white salt band up to 0.4 m. Glass milky #8fa39c.

DARK: glass opaque, sooted black in the top third, a dead wick just visible. It must look cold beside a sunlit wall.

LIT
- Core 0.09 m, nearly white (#fff0c4, emissive about 4). Glass amber (#ffbf6b, about 1.2), so the shape of the lantern stays readable. Today's plain ball burns out.
- One soft additive halo card, 1.1 m, with depth test on.
- The existing PointLight (16, range 7) moves into the lantern. It warms the house corner, the ornament from below and a pool of about 1.5 m on the path. No shadow map.
- Kindles over about 0.8 s with one falter; instant in reduced motion.

MOTION: all four lanterns swing about 2 degrees in the SAME phase, on the horizon's own sin(t*0.45). Four separate lamps moving as one is the same clue as the pendants indoors, and nobody comments on it. Still in reduced motion.

PLACES: record shop east, bookshop west, screening room west, workshop east but 0.15 m closer than now, because at narrow aspect ratios it is at the edge of the picture. Gap to the wall 0.3-0.4 m.

COST: about 1,500 triangles each, merged to 3 draws. The lantern is its own group so it can swing.

TESTS: exactly one mesh per lit lamp carries userData.glow. All stands stay inside the shore:lamps hotspot.

### Small things

- Same door four times: heavy, 0.68 x 1.45 m, round brass pane 0.26 m, sill raised 0.12 m, only the paint differs. The sills are absurdly high for houses on grass.
- Every house is held down: a flat iron strap over each back corner to a ring bolt in a stone. It looks like storm sense.
- Record shop: a leaning stack of three crates and a folded music stand under the window; one bench from the bandstand days, facing the wall.
- Bookshop: a parcel tied with string on the step, a boot scraper, and an oilskin hook by the door with nothing on it.
- Screening room: a rope between two short brass posts for a queue of nobody; one folding seat set outside, seat down.
- Workshop: a trail of pencil-grey footprints from door to bench and back; six chocks, one under each trestle foot and two spare; a small rubber tyre with a red rim like the car's.
- A rain barrel at each house except the screening room, with the wet mark on the outside of the barrel higher on one side than the other.
- Doorsteps worn in the middle by the same pair of feet: the same shallow dip, 0.3 m wide, in the same place on all four.
- Contact with the ground: a skirt of darker earth, longer grass and a few stones 0.25 m wide round every plinth, so the houses stop looking placed on top.
- Each path ends in a different surface for its last metre: planks, bricks, cracked tiles, gravel in a tin edge.
- One wire, slack, from the screening room to the workshop, with a rag tied at its middle. Skip it if it crosses the record shop's outline.

### Risks

MAIN RISK: CLUTTER AND MUSH
The brush eats everything under 0.07-0.13 m, and near-equal tones smear together.
- Build and approve the four outlines as flat black shapes first, on a phone aspect too.
- Then add wear as patches of at least 0.15 m with at least 15-20% difference in value.
- Then judge with the oil filter both on and off.

OTHER RISKS
1. LIT DOESN'T READ. The fronts are already orange from the low sun. Unlit glass must be blue-black, high roughness, no sun glint. Lit glass must be paler and yellower than any wall. Recess the openings at least 0.1 m.
2. TESTS THAT MAY BREAK (tests/unit/shore.test.ts). The swell must stay under 35% hidden, so keep the record shop's horn and lamp and the bookshop's new west lamp out of its three sampled columns. A ray at each house's origin +1.2 m must hit that house. All geometry and materials must be released.
3. LEAK. kit.dispose() frees only material.map. New bumpMap or roughnessMap textures need disposing too.
4. COST, my target rather than a measurement. Up to 10k triangles and 6 merged draws per house (mergeInto exists), one 1024 x 512 colour canvas and one bump canvas each. That is code only, so it should be a few KB gzip. On phones halve the canvases and skip the halo.
5. SPOILERS. No funnel, mast, wheel, lifeboat, anchor or port and starboard colours on the houses. No smoke from the swell. The strongest hints here are smoke drifting one way, lanterns in step and splayed rust; none needs a line of text. If in doubt, drop the smoke first.
6. BORROWED LOOK. A stepped cinema front and a leaning house are common types. What makes these ours is the horn, the spine windows, Draft's arm, the blank board and the key-shaped lamp tops. Keep those if anything gets cut.

Nothing here has been built or rendered. Screen positions come from projecting the current camera and ground() in a script, so check them on the first screenshot.

## record-shop (src/rooms/record-shop.ts); shared causes for all four rooms are listed here once

**First.** Shadow-casting sunset through the porthole plus a shade that really shades: one round patch of dusk across the floor, the rest quieter / Rebuild the counter front, stock shelves and till with panels, brackets, chamfered edges and directional grain; turn the book-like spines into records / New listening chair (buttoned, sunken, cracked leather) with the real headphones, and move the plant out of the wireless

**Light.** SHARED, ALL FOUR ROOMS. (1) Only the pendant throws shadows (kit.ts:131-134; no other light sets castShadow). Its shade is excluded (castShadow=false, kit.ts:129), so light goes straight through it and burns the ceiling orange above the lamp (north shot). Let the shade cast and set lamp.shadow.camera.near=0.05: three's default is 0.5, which would clip the 0.3 m shade. The result is a real pool of light with dark upper walls. (2) The sunset spot `dusk` (record-shop:146-147, bookshop:186-187, workshop:224-225) stands outside the wall but has no shadow map, and the east wall never casts (shell.ts:40-41). The sun therefore shines through solid wall and there is no window-shaped patch anywhere. Give it one 1024 map, east.castShadow=true and shadow.autoUpdate=false (draw once, it does not move). Here that throws a round, cross-barred patch from about x=2.5 across the floor to the west wall. It is the biggest single gain in light for one extra static map. (3) No ambient occlusion, so furniture floats. paint.ts:41 already keeps a depth texture: do a half-res AO before mTone (off at the lowest quality level), or put soft dark decals under every piece of furniture. (4) Metal has no scene.environment, so brass (metalness 0.5, record-shop:29) is a flat orange. Generate one tiny gradient environment (warm lamp, dusk, dark floor). (5) tests/unit/rooms.test.ts:136-150 demands exactly one shadow-casting PointLight per room, redrawn every other frame. SpotLight maps are allowed; replacing the pendant's own light means changing that test. HERE: unshadowed fills at 138 (4.5) and 150 (4) lie on top of a 0.85 hemisphere (142), so the south wall is even from end to end (median luma 62, 95th percentile 114). Cut both by about half once the sun patch exists. The picture light `wash` (148) casts nothing, so sleeves and ledges leave no shadow on the west wall: give it a static map too. The middle wall disc (131, black, roughness 0.35) sits at the pendant's mirror angle and reads as a cream plate: raise roughness to 0.6 or move it. kit.dropSmallShadows() is never called here, although the workshop calls it at 231: calling it helps pay for the new maps.

**Surfaces**

- SHARED: kit.mat (kit.ts:21) returns one flat colour, and no material in these four rooms has a bump, normal or roughness map. Add named materials to the kit (wood, painted wood, plaster, brass, iron, leather, velvet, vinyl) as procedural grain in object space through onBeforeCompile, so no UV work and no download
- SHARED: detail must survive the painter. The oil radius is height/190 (paint.ts:214), the smallest stroke cell is 0.95% of picture height and needs contrast to appear (paint.ts:22-26, 138-139). At 3 m and 810 px, 1 cm is about 2.4 px. So make grain, chips and stains 2-5 cm wide with clear value steps; finer texture is erased
- SHARED: strokes fall at random angles on plain surfaces (paint.ts:144-146), which is why wood, plaster and cloth all look like the same straw. Real grain contrast lets the `held` branch turn strokes along the boards; better still, write a per-material grain direction for the painter
- SHARED: an existing lever for half-sharp detail is transparent + NoBlending + opacity about 0.78, which gives a keep mask of about 0.39 through paint.ts:58. Use it for labels, ledger ink and dials; opacity 0.5 stays for covers
- Counter front `wood` (70): 4.3 m of one red-brown colour with floating black sticks (72). Needs vertical board grain, a paler hand-worn band under the top edge, scuffs at boot height
- Counter top (71): long horizontal grain, ring marks, a polished pale area in front of the till, dark end grain on the overhang
- Walls (30, 900 random dabs): old wallpaper or painted plaster with 0.5 m vertical seams, a damp tide line below the picture rail, a paler rectangle where a frame once hung. The keeper's line speaks of damp sleeves
- Wainscot (122): the panel is one flat plank per wall (dressing.ts:44), nearly the wall's own green. Darker tongue-and-groove with 8-10 cm boards
- Ceiling (36, one colour through shell.ts:30): boards between the beams, soot ring above the pendant
- Floor (31, kit.planks 92-106): grain is drawn as short bars and joints are 3 px of 1024. Wider dark joints, 4 board tones with more spread, nail heads in pairs, a worn path from the door to the counter
- Chair `cloth` (105): oxblood leather with cracks, paler rubbed arm fronts and seat edge
- Porthole ring and crossbar (41-42): brass with brown-green tarnish near the bolts and a bright rim where hands lean
- Sleeve faces (92, drawn by covers.ts:85): perfectly clean and flat. Add a round ring-wear shadow of the disc, whitened corners and creases, keeping the lettering sharp

**Shapes**

- SHARED: every kit.box (kit.ts:28) is a razor-edged BoxGeometry. Give boxes over 10 cm a 1-segment chamfer of 1-2 cm with a lighter vertex colour, so every edge catches light and looks worn at almost no cost. mergeInto (dressing.ts:23-24) copies only position, normal and uv, so it must also carry the colour
- SHARED door (shell.ts:52-70): the black backing is 2.06 m high (55) and the lintel starts at 2.12 (57), so a strip of bare wall shows above every door as a pale bar. Close the gap. The leaf needs plank joints, a thicker ring with proud bolts and a real lever handle; the lintel needs a moulding or one emblem per shop
- SHARED side lamp (kit.ts:109-116): a box with a ball stuck on it, blown out to flat cyan or orange, the same in every room. Make it a ship's bulkhead light: oval cast backplate with four bolts, ribbed glass, brass guard bars, conduit up to the ceiling. Keep the red and green
- SHARED pendant (kit.ts:126-131): bare cone, white ball, hairline cord, no ceiling rose. Here: a pleated petal shade echoing Jazzy's horn, brass gallery, visible filament, twisted cord, ceiling hook with a safety chain
- Ceiling beams (shell.ts:48): plain 0.16 x 0.2 bars. Add chamfers, knees or brackets at the wall, a split or two, iron straps
- Counter (70-72): framed and sunk panels, a kick rail in brass, a moulding under the top, rounded corner posts
- Stock shelves (54-67): three planks with no brackets or uprights. Add turned brackets, end cheeks and a cornice. The spines are 1.4-4 cm thick (59), so they read as books: use 0.5-1.2 cm records leaning in blocks, with taller divider cards and a few sleeves pulled forward
- Turntable (74-81): a slab whose black platter disappears. Add the four rubber feet and screws the text promises, a strobe-dot rim, a real S-shaped arm with counterweight and headshell, a raised lid
- Till (133): 40 cm and toy-like. Curved back profile, round keys on stems, side crank, a scrolled brass crest, open drawer lip
- Listening chair (104-109): five boxes. Buttoned back, rolled arms, piping, a seat that is sunk in the middle: the text says it holds the shape of one person, the model at 106 is flat
- Headphones on the chair (110-112): a half ring with two brass balls. Use buildHeadphones from headphones.ts:6 (already in the build) with a cable down the arm
- Bins (99-100): solid boxes hanging from 0.31 to 0.73 m with no legs under them. Add legs or a plinth, real side walls with a rim, handles, divider tabs, the cork slips the text mentions
- South cabinet (126-128): the plant pot (130, x -1.9, base 0.765) stands inside the wireless (world x about -1.85), so leaves sprout from its lid. Move the plant to about x -1.05. Give the wireless rounded top corners, a woven grille, a lit dial and an aerial
- Porthole (41-45): one smooth ring. Two stepped rings, a hinge and two butterfly dogs, eight domed bolts proud enough to throw a shadow, a deep sill with a tide mark

**Wear**

- Seat hollow and one dark, greasy head mark on the chair back: one person sat here for years
- Crescent worn pale in the counter top in front of the turntable, with four newer, shinier screws round its feet
- Mugs' rings on the small table (136) and one burnt patch on the counter
- Arc scratched in the floor by the door leaf; doormat (122) bald in the middle
- Green-lamp glass spotless while its backplate is tarnished: the text says somebody inspects it daily
- Damp stain creeping from under the porthole and rippled lower sleeves in the bins
- One paler square on the wall by the clock where something was taken down
- The hatch boards slightly off in grain, as the text says, with dust in the finger slot

## bookshop (src/rooms/bookshop.ts)

**First.** Three bars of sunset through three deep window reveals, falling across floor, chair and west case / Real books: rounded spines, bands, page blocks, sagging shelves under a cornice, all still instanced / A desk with panels, gallery and reading lamp, and a register whose handwriting can be seen

**Light.** Dark without a scheme: median luma 47 in north, east and south. The hemisphere (182, 0.95) plus unshadowed `fill` 5 (190) and `porch` 4 (191) light everything a little and nothing on purpose. `dusk` (186-187) sits at y 2.7 outside three slots that run from 0.95 to 2.5 m (36), but casts no shadow. With a static map and the east wall casting, it gives three long bars of orange over the floor towards the west: exactly the text's image of windows laying their light like pages. `wash` (188) lights the four covers with no shadow under covers or ledges (154). The pendant shade glows yellow and leaks through to the ceiling (kit.ts:129). The long desk front (71-73) is a dark blue block because nothing reaches it. Shelf interiors get no occlusion, so books look pasted on black: darken each bay towards its back and top (baked vertex colour is enough). Suggest cutting fill and porch by half, adding a green-shaded reading lamp on the desk aimed at the register, and calling kit.dropSmallShadows(), which is missing here.

**Surfaces**

- Navy bookcases (29, 69-70) and desk (71): painted wood with brush direction, chipped edges showing walnut under the blue, darker grime round handles. Now they are flat #223f5e
- Sky-blue desk panels (73): seven identical flat plates. Crackle in 3-5 cm patches, a rubbed pale area at knee height
- Desk top `pale` (72): long grain, ink stains round the inkwell, a leather writing inset with a tooled border under the register
- Walnut cases (119, 120, 133): visible vertical grain on the 0.36 m sides, end grain on the cornice
- Book spines (46, plain boxes, one flat colour each): shade each with 2-3 raised bands, a label block and a darker head and foot, chosen by instance id in the shader. Paper-coloured tops with page lines, mixing cloth, leather and torn paper wrappers. Large cream ones read as blank blocks
- Wall (31): blue limewash with horizontal lap marks, darker corners, a hairline crack above the windows
- Register pages (81-96): the ruled lines and handwriting are drawn but the painter wipes them, so the book is blank. Give `ruled` the keep-sharp setting (transparent, opacity 0.5, NoBlending) already used for the workshop sheet (workshop.ts:115)
- Oilskin (137): waxed cotton with crackled fold lines, darker hem, salt marks; one even yellow now
- Globe (174): green ball with four overlapping balls as land. One small canvas map with paper gores and a yellowed varnish
- Rug (170): only a border and three diamonds from dressing.ts:52-61. Woven bands, worn-through foot track, one turned corner
- Floor (32): same planks as the record shop; use narrower, darker boards with wax shine in the untouched corners

**Shapes**

- Bookcases (49-66): two posts, a plank on top and level shelves. Add a stepped cornice, fluted uprights, a plinth, shelves that sag 1 cm in the middle, brass shelf-letter plates and a lamp rail. Join the two north cases with an arched crest over the middle post
- Books: BoxGeometry(1,1,1) at 46. Use one low-poly unit book with rounded spine, cover overhang and recessed page block. It stays one instanced draw. Add horizontal stacks, ribbons and paper slips
- Windows (108-114): four flat bars round a hole in a wall with no thickness. Add a 25 cm deep splayed reveal, a sloped stone or oak sill, narrow shutters folded back, lead bars, a brass stay. Pointed or book-spine-shaped heads would give the room its signature, inside and out
- Ledge under the windows (115): one blank 2.3 m brown block. Break it into a window seat with panel doors, ring pulls and a cushion
- Long desk (71-74): moulding under the top, turned corner columns, a real brass gallery on short posts instead of one bar, a small card drawer row
- Inkwell and quill (75-76): faceted glass, brass collar, a split feather instead of a tapered rod, a blotter and the two stamps' ink pad
- Pendant (183): plain ochre cone. A drum of overlapping parchment leaves or a stepped green-glass library shade with a pull chain
- Ladder (122-129): round rods with tiny rings. Flat side rails, worn round rungs, big buckled leather straps, a hook rail along the case
- Coat (138-148): one extruded front. Hollow it: 3-4 long folds, pocket flaps with weight, a hanging belt, an open collar with dark lining
- Chair (177): spindles are straight rods and the cushion a slab. Curved top rail, a dished seat, slightly splayed legs
- Stool and piles (171, dressing.ts:88-90): identical slabs. Offset covers and page blocks, one open book face down
- West case (157-166): 4 m of straight boxes. Bay arches or a carved apron, small label holders under each bay, the loose cards bigger so they read

**Wear**

- Paint gone to bare walnut at the desk's front edge where people lean, ink thumbprints near the register
- The handwritten card DO NOT PUT OUT on the base of the green lamp: the text describes it, the model has none
- A round inkless dent on the Tractatus line, visible in raking light
- Ladder rungs three to five hollowed and pale; buckle marks on the case behind
- Coat: worn hem, one replaced button, a key-shaped shadow in the pocket (the text mentions the lining)
- Sun-faded spines on the case beside the windows, full colour in the shaded corner
- Rings from a cup by the globe, drips of candle wax on the ledge
- Dust on the top boards of the cases, broken where a book was taken

## screening-room (src/rooms/screening-room.ts)

**First.** Relight from the screen: blue graze on curtains and stage, rim on Twenty-Four, seats as silhouettes with long shadows, pendant and sconces no longer clipped / Rebuild the four seats and the proscenium: these two are the whole north view / Patterned wall and lit velvet folds, then a finished film cabinet and box-office stand

**Light.** Darkest room: north median luma 26, 5th percentile 9. The keeper, Twenty-Four, dissolves: black body against black, only the feet, lens and reels are left. The screen is the main light in name only. `glow` (164-165) is a spot at the screen's foot aimed at the floor beyond the seats, so floor and armrests go blue-grey but curtains, stage, ceiling and the keeper's edge get nothing. Meanwhile the pendant behind the viewer (161, z 1.35) lights the seat backs from the front, so the seats look like flat red discs instead of dark shapes against the sea. Fix: lower the pendant in the north view's direction, put a RectAreaLight-like pair of soft blue spots left and right of the screen that graze the curtains, add a cool rim light on Twenty-Four from the screen side, and let glow cast one map so the seats throw long shadows towards the viewer. Vary glow slightly with the sea (still when mood.calm). Do NOT add a projector beam: twenty-four.ts:1-3 says the lens is never lit, that is the story. The pendant bulb (kit.ts:130, emissive 5) is a white hole in the south view, and both sconces (135) are clipped too. `wash` (166) paints the wall between the posters brighter than the posters. The shadow filter at 172-176 is an older copy of kit.dropSmallShadows with a 0.2 limit: use the shared one.

**Surfaces**

- Wall (32): one saturated red with random dabs. Damask or striped wallpaper in 25-30 cm motifs, two close reds, or quilted acoustic panels with buttons above the rail; matte in the dark end, slightly lifted sheen near the sconces
- Velvet (34, 39-47): dark red smear beside the screen. Darker valleys and lighter ridges baked by the same sine as the folds, dusty upper edge, a sheen term at grazing angles
- Seat `plush` (61): velvet pile with brushed-back patches; the third seat, `worn`, is just another flat orange. Keep it red at the rim, bald and pinkish in the middle where a back rests
- Seat iron (61, 68-69): chipped enamel, bare metal at the feet, rust round the floor bolts the text calls screwed down
- Film cans (82, 89): twenty the same. Brushed circular marks, 3-4 metal tones, dents, rust along the lip, two with paper tape
- Cabinet steel (82, 85-86): hammered grey-green paint with chips at each slot's lower edge
- Plan chest under the posters (147-155): near-black. Warm walnut veneer with grain running across all drawers, or it stays invisible behind the ropes
- Wainscot (134, #3a1d26): reads as a black band in three views. Lift it a step and give the panels a visible bevel
- Carpet runner (134): woven pattern running lengthwise, flattened pile along the middle, rubber edge
- Floor (33): black boards with no pattern. Aisle carpet or painted boards with scuffs lit by the screen
- Rope (137): twisted cord stripes; posts (136) polished at hand height, dull at the base

**Shapes**

- Seats (62-71): two squashed capsules and a box, the smoothest objects in all four rooms. Stepped Art Deco backs with piping, a wooden back shell with three screws, cast side frames with a pierced pattern, curved wooden armrests, a brass number plate each (the third says 3)
- Proscenium (52-57): four dark bars and a flat valance. A stepped gilded frame round the screen, a swagged valance with gold fringe and tassels, footlight shells along the low stage, and curtains tied back so the folds open out
- Side curtains (55): seven even sine folds. Irregular pleats, a pooled hem, a heavier roll at the inner edge
- Pendant (161): bare cone. A shallow stepped glass bowl on three chains, or a small tin-can lamp with a film-perforation rim
- Sconces (135): a truncated cone on a stick. Fluted glass fan shells on a stepped brass plate, light going up and down the wall
- Cabinet (81-93): a bare grid with no feet, sides or top. Riveted side plates, lion or bun feet, a top cornice, numbers on the slots, leather straps with a real buckle and loose tongue, one slot open and one can half drawn out
- Lone can (94-98): give it a hinged lid, embossed ring and a scar where a label was
- Winding bench (99-111): two plates on sticks with a hair-thin rod as film. Cast stands with crank handles, a film strip with perforations sagging between the reels, a lens on an arm, curls of film on the floor, a light table that glows softly
- Ticket stand (118-123): a slab with a magenta square. A small box-office booth: arched front, brass grille, moulded sides, a hook for the roll. The spool (129) is a plain cylinder: add a core hole and a trailing strip of perforated tickets
- Posters (141-145): four thin brass bars. Deep stepped frames with corner blocks and a small picture lamp above each; empty frames or old nail marks for the missing three so the wall is not bare
- Lines 156-157 build a second rail and nine boards on the west wall exactly where d.wainscot (134) already has them. Delete them, they overlap
- Rope posts (136): domed base with a rubber ring, a knurled collar and hooks, instead of the rope vanishing into a ball

**Wear**

- Third seat: bald velvet, a sagging pad and one replaced screw; the other three nearly new
- Floor worn pale only in front of seat three
- Ticket stubs all numbered 3 and all torn at the same slant, as the text says: now they are plain rectangles (124-127)
- Newer leather straps on an old cabinet, with scratches from the night the cans rolled out
- Smoke-yellowed ceiling above the pendant, water ring near the green lamp
- Curtain hem greyed with dust and one gold tassel missing
- Drawer edges on the chest polished round the pulls, one drawer not quite shut
- Faint paler rectangles on the wallpaper where other posters hung

## workshop (src/rooms/workshop.ts)

**First.** Break the flat light: halve the hemisphere, stronger pendant, six-pane sunset grid with shadows, and a bench lamp that stops at the bench / Replace the straw wall and veiled floor with whitewashed boards and worn painted planks whose strokes follow the grain / Rebuild the drafting desk (parallel rule, swing lamp, cast legs), the six different key drawings and properly shaped tools

**Light.** The opposite fault: everything is equally bright. The hemisphere is 1.5 (220), the pendant only 5 (221), so its shadows vanish: neither the stool nor Draft has a readable one in the north view. Drop the hemisphere to about 0.8, raise the pendant to about 11 and let the dusk (224-225) through the six panes as a static shadow map: a grid of orange window light over floor and plan chest is what this room needs (the opening is 1.32-2.44 m high, the light at 2.9, so it lands from about 1 m inside the glass onwards). `work` (228-229, strength 22) passes through the bench: the lower shelf and boxes glow as white as the top and the car throws no shadow on the bench. Give it a shadow map; the car's lidar moves, so refresh every other frame alternating with the pendant. Its cone also bleaches the wall behind the car, so tighten the angle or aim lower. The south wall has no light of its own and is flat (95th percentile 133): a small tin wall lamp over the tool board, raking across the tools.

**Surfaces**

- Wall (73): the worst of the four. Six close greys as 900 random dabs come out as hay. Whitewashed horizontal ship boards 18-20 cm wide with dark joints, knots showing through and nail rust, so strokes follow the boards
- Floor (74-75): kit.planks under a 55% grey veil, so the joints vanish and strokes go random. Remove the veil and paint the wear instead: grey paint worn to timber in front of desk and bench, drips, chalk marks
- Steel blue (71) on beams, frames, bench legs, chest, wainscot alike: one colour for wood and metal. Split it: enamelled steel with chips and rust edges, and painted timber with brush marks
- Bench top `ash` (157): planed boards with gaps, saw cuts, glue, burnt spots, dark oil under the vice
- Drawing board `pale` (85): cross marks from knives, pin holes, tape residue, a darker border where paper never covered it
- Drawing sheet (97-115): clean white. Eraser smears, thinned translucent areas, graphite fingerprints, curled corners. The text says the paper is worn thin
- Orange parts (71): every orange thing (shade, tray, stool seat, handles, sill) has the same value. Vary them and scuff the edges to primer and metal
- Plan chest (211-217): ten identical blue drawers. Hammered enamel, rubbed bare round the grips, drawer slits with real depth
- Peg board (175): drilled hole pattern in 3-4 cm pitch, paler ghosts round the tools
- Tyres (164 and car.ts): blocky tread and grey dust; the vice (162): cast iron, bright jaws, chipped blue
- Jars (200): glass with visible contents and drips down the label, not coloured cylinders

**Shapes**

- Drafting desk (83-93): add a parallel rule on wires, a clamped swing-arm lamp, a brass protractor head, cast-iron scissor legs with a wheel at the pivot (now a plain ball at 88), a pencil tray with a lip
- Six drawings on the wire (139-143) share one texture and one key, yet the comment calls them earlier versions. Draw an atlas of six keys, each a little different, hang them with curl and real pegs
- Pendant (221): orange cone. A deep enamelled factory reflector with white inside, wire guard, counterweight pulley and a flex looped to the wall
- Tools (177-188): bars and boxes. Use extruded outlines with holes: claw hammer, tapered saw with teeth, ring spanner, crossed pliers, G-clamp with thread. Shift the painted outline shape to match
- East window (150-155): thin bars in a wall with no thickness. Steel casement with rivets, a deep sill with offcuts and shells, one pane tilted open on a stay, a handle
- Bench boxes (160): four blank cubes. Dovetailed or metal-cornered crates with handles, stencil marks (English), one lid open with cable spilling out
- Vice (162): two blocks. Curved body, jaws, screw thread, sliding bar with ball ends
- Stool (128-132) is the best object here, but the seat is a flat disc: dish it and add the rust the text mentions to the thread
- Tool trolley (189-191): boxes on cubes. Rounded corners, drawer lips, a push handle and real castors, one drawer open with sockets
- Rack of rolls at the left edge (144-146): solid white posts. Spiral paper ends, tape bands, tags, two sizes
- Jar shelf (198-201): different lids and brush handles sticking out; brackets as cast scrolls
- Boards on the west wall (205-209): straight planks behind the sheets. Real bulldog clips, curled lower corners, pencil notes in the margin
- Cable coil (192-193): four clean rings. Uneven loops, a plug hanging down, a tie
- Add what makes it a workshop: shavings on the floor, a small 3D-printer-like or soldering corner on the bench, a pinned-up ruler and pencil marks at the green lamp

**Wear**

- Pencil height mark beside the green lamp: the text describes it, the model has none
- Stool rusted fast at its height, a rust ring on the floor, elbow polish on the desk's front edge
- Pale outline of a key under the drawing, graphite smudges round the board's left hand side
- Eraser crumbs on the tray and floor below it, pencil stubs of falling length
- Plan chest: top drawer grips polished, bottom ones untouched and dusty (finished at the top, unfinished at the bottom)
- Tape marks and old pin holes round the three boards
- Tyre tracks and a small scrape on the bench under the car
- Door sill (172): bright orange paint kicked through to steel in the middle; the ruler beside it with its lower marks rubbed off

## arcade

**First.** Make neon light things: halo cards, coloured pools on wall and carpet, contact shadows under every machine / Rebuild the two cabinets: T-moulding, printed marquee and side art, real coin door, worn panel, different outlines / Denser worn carpet with trodden paths and stains, so the lower half of the picture stops being black

**Light.** Screenshots arcade.png, arcade-2..4.png are current. (1) Neon looks like coloured tape: the strips (arcade.ts:47), the zigzag (:95), the heart (:94) and the poster frames (:101) are emissive only. There is no halo, no colour spill at the strip, and paint.ts has no bloom. (2) The floor is near black: carpet base #1c1928 (:36) x hemisphere ground #3a2440 (:121), and no neon reaches it. The legs of the keeper Coin (chassis.ts:9 #22201f) disappear, and machines, claw and stools have no visible contact shadow. (3) Only the pendant casts shadow (:122 -> kit.ts:133), at power 6. The two 13-power washes (:130) light both poster walls evenly with no shadow, so frames, books and stools look pasted on. (4) Pendant: the lamp hangs 4 cm below the rim of its shade (kit.ts:129-132) and 0.32 m under the ceiling. The shade blocks nothing, the ceiling gets a brown-orange stain, and the shade reads as a white saucer. (5) Machine screens (:59) and marquees (:56) throw nothing on their own control panels or on the floor. Fix: additive glow cards behind the neon plus a coloured pool on wall and carpet (baked into the floor map or an additive quad); a small shaped cyan/magenta spill in front of each machine; dark contact cards under machines, TV stand, case, claw and stools; washes narrowed to picture-light pools; one cool rim light from the TV side for the legs.

**Surfaces**

- Walls (:34, 900 random dabs, no structure) -> old glued wall carpet or painted ply: vertical panel seams every 1.2 m, screw heads, scuff band at 0.7-1.1 m, a paler rectangle where a poster hung
- Carpet (:35-45, 26 marks on a 4.5 m tile, lines about 4 cm wide) -> 3x denser and smaller print, woven grain, seam tape between lengths, paths trodden grey from door to ladder and in front of each machine, gum spots, one cigarette burn
- Machine bodies violet/teal (:54, :62) -> laminate with woodgrain edge where it has chipped, vertical paint grain, faded side
- Side panels black (:55) -> printed side art (own abstract rays and rings) scratched at hip height
- Control panel (part of the cabinet() profile, :51) -> brushed metal overlay, circles worn bare round each stick and button
- Marquees yellow/pink (:56) -> backlit printed glass with English lettering (invented game names), hot tube line in the middle, dirt in the corners
- Screens (:59) and TV picture (:75) -> scanlines, curved vignette, dust and one reflection streak; screens should be rough 0.15, not matt
- Case spines (cases.ts:13-24, one flat colour each) -> spine atlas with bands, label blocks, scuffed tops
- Claw body (dressing.ts:121) -> enamel with chipped corners, fingerprints on glass panes (it has no glass now), sticker residue

**Shapes**

- Two cabinets (:52-61): bodies are one flat extrusion with square edges (coin.ts:9 bevelEnabled false). Add T-moulding along the profile, speaker grille slots under the marquee, recessed screen bezel, coin door with frame, hinges, lock and lit reject buttons, a kick plate, levelling feet, rear vent and cable
- Make the two machines differ in outline: one tall with a crowned marquee, one low or with a rounded top. Now they are the same mesh in two colours
- TV (:70) is two boxes: rounded shell, bulging tube glass, tapered back, vents, dial with ticks, cloth speaker
- Console (:69) is one cream box with a red bar: cartridge slot, two pads on curly cables leading to the cushions
- Cushions (:79-82) are squashed spheres and look like enamel dishes: flat-bottomed, pinched, with piping seam, button dimple and a sat-in dent; roughness from default/0.4 to 1
- Cables (:85) are four straight parallel rods that merge to one white dash line in arcade.png: let them sag and cross between clips, thicker black mains lead, tape strips lifting
- Novel case (:106): one row, things 10-20 cm thick, all flush = wall of slabs. Use 3-6 cm thickness, box sets, some lying flat, some leaning, one gap
- Stools (:125): give them a chrome ring, split vinyl top with foam showing, bolted foot
- Pixel heart and zigzag: glass-tube neon with stand-off clips, end caps and a lead to a transformer box
- North wall is empty between things: add a change machine, a wall socket and a framed instruction card

**Wear**

- Left stick ball paler and panel bare under it (matches the arcade key's worn left arm, key.ts:88-92)
- A patch of carpet worn to the backing in front of the first machine only, and two dents where a third machine used to stand
- Coin scratches round both coin slots; one marquee tube dying at one end (steady when motion is reduced)
- TV stand brass edge (:69) dull except where the cushion sitter leans
- HIGH SCORES board (:111-116): faint screen burn, dead pixels in one digit, magenta frame with one dark segment
- Marker tally and peeled sticker corners on the claw machine; toys all pressed to the glass on one side

## contemplation

**First.** Rescue the lamp: a designed oil lamp with a visible flame, bounce light under the table, no black disc / Rebuild the chair: buttoned velvet, curved back, turned wood, wear on arms and headrest / Narrow boards, wood grain and tone separation between wall and wainscot

**Light.** The best-lit of the four, thanks to one low lamp (contemplation.ts:116), but: (1) lamp y 1.34 over a table of r 0.36 at y 0.7 throws a solid black disc about 1.5 m wide on the floor (contemplation-2.png). It is hard-edged and is the biggest dark shape in the view; no bounce reaches under it. (2) Candle and chimney (:82-84) sit inside a 15-power light, so candle, glass and flame merge into one white cylinder; you cannot see a flame. (3) Book towers and the whole west wall have their shadows switched off (:73, :130), so in contemplation-4.png frames and folder case lie flat, lit by one 12-power wash (:128). (4) The empty frame's gloss (:105 roughness 0.25) catches that wash as a fuzzy white blob. (5) North view is evenly dim: light from the candle does not visibly come from the right on the chest (extra points at :129 fill it in). (6) Wainscot #2c4a3a (:118) equals the wall #2b4a3b (:39), so the panels vanish. Fix: warm bounce fill under the table and a softer edge to its shadow; keep the flame visible by not lighting candle/chimney with that lamp (lower-power own material, darker glass, bright core); drop the first point of :129 to about 1.5 so the candle side models the chest; a painted contact and frame shadow on the west wall; wainscot a step darker and browner.

**Surfaces**

- Walls (:39, random dabs) -> faded green damask or grasscloth: a low-contrast repeat of 0.5 m, vertical seams, damp stain in one upper corner, darker smoke bloom above the candle
- Floor (:40, planks 0.64 m wide, darkened 35%) -> 12-14 cm boards with end joints, dark gaps, nail heads, scratches by the chair legs, polish left round the rug's edge
- Chest, table, chair, clock and frames (:37 wood, dark: no map) -> walnut grain along the length, ring stains on the table top, lighter rubbed edges
- Chair felt (:88) -> velvet with nap: pale direction streaks, darker where a back and head have rested, seams and piping
- Brass (:37, metalness 0.5, nothing to reflect) -> tarnish in recesses, bright on rims
- Drawer cards (:48-52) -> foxing, thumbed lower edges
- Round rug (:42, one flat green with a gold arc) -> pile direction, moth-thin patches, short fringe
- Wiped board (:90-95) -> slate with ghost writing layers, circular wipe marks, chalk dust fallen on the ledge
- Framed papers (covers.ts:19-46, sharp and perfectly flat) -> laid-paper grain, faint fold cross, tone darker at the edges, mount board with bevel
- Ceiling (shell.ts:30, one colour) -> boards or cracked plaster with soot over the candle

**Shapes**

- Chair (:88-89): seat and back are straight slabs 11 and 9 cm thick; the buttons are wood balls of 1.6 cm that never show. Give it a curved, buttoned back with real dimples, sagging seat, scrolled arms, turned legs, a crest rail with a cut-out
- Table and lamp: add moulding to the edge, a turned column and three curved feet (now cyl on cyl, :79). The candle holder should be a proper brass chamberstick or oil lamp with ribbed burner, wick wheel, ring handle and a bulged chimney (lathe) - this is the room's only lamp and should be its signature
- Chest (:46): flat box fronts. Raised drawer mouldings, dovetails on the open drawer, carved apron, turned feet, keyholes
- Loose slips (:62) read as white confetti: some folded, some with ink lines, one dropped on the floor below
- Frames (:100): four square sticks. Mitred two-step profile, picture wire, small brass number plate left blank
- Folder case and book towers (cases.ts:10-24): every spine flush, same depth, upright. Leaning groups, books on top of books, ribbon markers, a gap
- Clock without hands (:121-123): stacked boxes. Arched hood, glass door with frame, moulded plinth, finials, weights behind the pendulum
- Ladder and door are the same as in every other room: panel the door in the wall's green cloth with studs
- Book piles (:96, :119): plain boxes of one colour. Page block set back from the cover on three sides
- Whether: keep as is, only add tarnish, a chip in the lower plate and fine scratches on the glass

**Wear**

- ANSWERED drawer: ring worn bright already (:60); add a rubbed patch of varnish round it and scrape lines at its sides
- BETTER NOT ASKED: dust along the top of the front, tarnished ring, keyhole painted over, no floor wear before it
- NOT YET ANSWERED: runner worn low so it hangs a little crooked, paper scraps on the floor
- Chair: armrest ends bare of varnish, a book-shaped pale patch on one arm, carpet dent where the front feet always stand
- Old wax rings and drips on the table; open book with a stained page
- Paler rectangle on the wall beside the empty frame, as if the paper had been tried and taken down
- Clock face with two faint arcs where hands once rubbed

## anime-room

**First.** Break up the one orange: darker floor and ceiling, less hemisphere, blue TV light and cream table light as accents / Rebuild TV, sofa and floor lamp as designed objects with curves, seams and trim / Give storyboards, posters and jars real variety and tape/pin/paint wear

**Light.** Screenshots anime-room-0..3.png are from 29 Dec and lack the wainscot, lanterns, plant, fan, tub, stools and sketch boards now in anime-room.ts:97-105: retake before judging layout. What still holds: (1) wall #d08a4a (:32), floor washed 60% with #c9a06a (:33), pine #c79a63 (:30), wainscot #a5673a (:98) and ceiling #7a5238 (:34) are all one orange of similar value. In anime-room-1 and -3 the floor, wall and tape chest run together. (2) Hemisphere 1.25 in #ffe2bd/#6a4632 (:109) plus four fill points (:113) erase shadow; light table, TV stand, sofa and case have no dark under them. (3) The pendant (:110) is hidden against the ceiling and gives a white saucer and a yellow stain. (4) TV noise lights the room with a steady point (:113, second entry) and leaves no blue on rug, stand or doll. (5) The light table (:73, emissive 1.1) is white all over and gives no upward glow on shelf, jars or wall. (6) The floor lamp's shade (:67) glows, but the pool behind it is only a point light at another spot. Fix: hemisphere to about 0.7 with a cool or plum ground colour; push the floor to darker honey-brown and the ceiling to deep umber; make TV blue and the light table's cream the two accents against the orange; a small flicker on the TV light (still when calm); upward glow on the paint shelf; contact shadows.

**Surfaces**

- Walls (:32) -> thin vertical tongue-and-groove or faded stripe wallpaper, tape residue and pin holes, sun-faded band
- Floor (:33) -> 10-14 cm boards or tatami-like mats with dark cloth borders; the 60% wash wipes out all grain and seams
- Round rug (:35) -> braided rag rug: ring-by-ring braid texture, loose end, one frayed place
- Sofa plump() (:55-56) -> corduroy or wool: ribs along the length, seams, buttons, bobbles, darker sat-in cushion
- TV shell rust and dark bezel (:41) -> walnut veneer or cracked plastic with scuffed corners; brushed front strip
- Screen (:44) -> curved glass with a corner vignette and dust ring; noise in rows, not dabs
- Pine frames, table and chest (:30, no map) -> knots and long grain, rounded worn edges, paint spots on the light table
- Six storyboards (:46-51) -> each its own drawing; all six now share one 168x256 map and turn to white dabs in the oil pass. Draw fewer, thicker lines with 2-3 flat tones, or mark them keep-sharp
- Cartons (:95) -> corrugated edge, peeled tape, water mark, English marker word such as FRAGILE
- Paint jars (:84) -> coloured drips down the glass, crusted caps, fingerprints
- Tapes (cases.ts) -> white label strip with pen marks on every spine

**Shapes**

- TV (:41): box with a flat face. Rounded shell, deep tapered back, splayed legs or feet, dial with numbers, cloth speaker, handle, sticker
- Machines under the TV (:40): three plain boxes. Add a tape slot, clock window, buttons, leads that run up to the TV
- Sofa (:54-57): oak slab, four capsules. Rolled arms, piping, a thrown blanket, wood feet that show, pillow with pinched corners
- Light table (:70-82): add a peg bar with pins, tilting ratchet, drawer, clip lamp, eraser crumbs, stacked sheets with uneven edges
- Floor lamp (:67): cylinder and rod. Pleated paper or mushroom shade with frame ribs, pull chain and a crooked neck, as the room's signature lamp
- Pendant (:110): replace with a paper lantern or enamel shade with ribs
- Paint jars (:84): 17 equal cylinders in a perfect row. Vary height, gaps, two lying down, brushes standing in one
- Magazine stack (:66): 9 blocks. Page edges, curling top cover, spine bands
- Lanterns (:104): spheres. Horizontal bamboo ribs, open bottoms, slight squash, warm light on the wall behind
- Cartons (:95): open flaps on one, something rolled sticking out
- East wall between shelf and beam and all corners: add a pinned colour chart, timing chart strips, coat hook

**Wear**

- Right sofa seat sunk (already :56): add a shiny flattened patch, blanket thrown to cover a split seam
- Ring of paint dots on the floor under the light table and coloured finger marks on its front edge
- Steel ruler (:81) edge worn, cut marks in the table top
- Bent aerial (:45): foil wrap on the tip
- Poster corners with old tape layers and pin holes from earlier posters; one corner curled
- Two tape spines pulled half out, one lying on top of the chest without its box
- Rug edge turned up by the TV, where people get up to hit it
- Door: smudges at hand height, paint chipped to an earlier green coat

## composition-room

**First.** Relight: weaker pendant off to one side, strong violet screen glow, a dusty shaft over the sheets / Real cloth: deep folds, weave, creases and recognisable shapes under both sheets / Dust as storytelling: thick on everything, clean where someone still touches it

**Light.** Screenshots composition-room-0..3.png are from 29 Dec and lack the wainscot, wooden diffuser blocks, plant, picture and stool now in composition-room.ts:115-117: retake. What still holds: (1) the pendant (:113, power 12, z 0.35) hangs over the middle, on the viewer's side of the desk, so the desk is lit from the front and nothing on it has a dark side; hemisphere 1.3 (:114) fills the rest. (2) The screen glow (:120, 1.6, reach 2.6 m) hardly tints wall, desk or bench, although this is the story light of the room. (3) East wall (view 1) has no light of its own except the green lamp, so sheet, boxes and wall have the same mauve value and the sheet reads as a painted box. (4) Dust (:109) is 46 specks of 6 mm at 0.55 opacity with no beam to float in; the oil pass covers them. (5) Grey-mauve wall, sheet, rug and curtains share one tone. Fix: pendant to about 7 and moved towards the back or side; screen glow to about 3.5 violet, reaching keys, bench and wall; a dim shaft from the ladder hole or a side spot across the sheets, with a faint additive cone holding the dust; stronger raking light on the sheet folds; contact shadows under desk, bench and cartons.

**Surfaces**

- Walls (:30) -> painted fibreboard: 1.2 m panel seams, screw dots, clean rectangles where foam or posters came off, glue blobs beside the unfinished foam end
- Floor (:31, 0.64 m boards, 42% grey wash) -> narrow boards with dust thick along walls and under the desk, clear footprints from door to desk
- Desk (:48-52) -> the dust map is the right idea but too even: clean shapes where hands, mouse and a cup stood, wood grain, chipped front edge showing chipboard
- Sheets (:29, :36-44) -> the wall's dab texture in another tone. Needs cotton weave, ironed fold lines, yellowed creases, a dust-grey top and clean sides
- Computer plastic (computer.ts:10) -> yellowed unevenly, darker vents, finger grime round the button, ghost of a peeled sticker
- Speaker (:58-59) -> black vinyl woodgrain, torn cloth ring, paper cone with a dent, dusty top
- Foam (:88) -> already the best relief: add crumbling tips, some tiles faded, one hanging by a corner
- Cartons (:63, :82, :105) -> corrugated edges, sagged lids, brown tape lifting, English label MIXES or CABLES with a blank date
- Calendar and score (:73-78, :98-99, sharp) -> paper grain, sun fading strongest on one side, foxing at the holes
- Bench (:62) -> cracked leatherette with seams

**Shapes**

- Sheets: fold depth is only 2-7 cm (:40) and the top is flat (:41). Deeper pleats at the corners, a hem pooled on the floor, and hints of what is under it (piano lid step, stool, mic bump) - now both are plain boxes (:81, :105)
- Hanging cables (:67, :106): 4 near-equal circles that merge into one thick ring. Real coils with uneven loops, a tie, a plug hanging down, a wooden peg
- Speakers: rounded baffle edge, bass port, tweeter guard, terminal and cable; one stand tilted
- Desk (:52-54): box on four rods. Add drawer unit, cable tray with hanging leads, mug, notebook, pencil, lamp
- There is no desk lamp: add a jointed arm lamp with a dented shade, switched off, as the room's signature shape
- Shelf boxes (:66): six plain blocks. Tape reels, a drum machine with knobs, jewel cases, one box with its lid off
- Computer (computer.ts:12-32): add bezel step, vent slots, a mouse with its cable, a floppy left halfway in
- Music stand (:95-97): solid black board. Pierced lattice, folding joints, wing nuts, the lower lip bent
- Mic stand (:84) stands alone: weighted base with rubber ring, clutch handles, a cable still clipped on
- Pendant (:113): perforated metal or felt-lined shade fit for a studio
- MIDI and headphones are fine: keep, add wear only

**Wear**

- Dust everywhere except what is still used: clean key tops around the stuck seventh key, clean mouse track, clean headphone band
- Dust outline on the desk where a second keyboard stood
- Calendar curl (:80) made larger, earlier pages torn, wall behind it darker
- Glue dots and a pencil grid where the last foam tiles (:90) were never put up
- Rest's dust sheet: grey on top, thumb-worn hems by the brass hands; keep his closed eye and arm
- Bench seat split at one side with tape over it
- Tape marks on the floor for a stand that is gone; coffee ring on the crate of paper (:101)
- Cobweb in the ladder corner and between shelf bracket and wall (thin alpha card)

## shared code behind all four (fix once)

**First.** Fix the red/green lamp glare on the beam and the pendant whose shade does nothing (kit.ts:109-141) / Shared generated detail materials + chamfered, edge-worn boxes, with contrast and size that survive paint.ts / Contact shadows and corner darkening in every room, then lower the hemisphere lights (1.15-1.3) by about a third

**Light.** (1) Largest single flaw, seen in every east and west view: sideLamp hangs at y 2.35-2.42 on z 0 (kit.ts:109-116), 12-19 cm under the ceiling beam that also runs at z 0 (shell.ts:48, underside 2.54). The beam turns into a blazing red or green slab, brighter than the pictures. Move the light down and out, or lower the beam's share, and give the lamp a cage, hood and backplate; keep red west and green east (unit test). (2) Pendant (kit.ts:126-141): light below the rim, shade casts no shadow, shade is a bare 32-sided cone. Put the bulb inside, let the shade shape the light, dim the ceiling. (3) No environment map exists anywhere in src, so all metalness 0.4-0.55 brass and steel only looks dull. Generate one tiny room-coloured PMREM per room. (4) No ambient occlusion or contact shadow. Cheapest: soft dark cards under furniture plus a corner gradient baked into wall and floor maps; or half-resolution AO from paint.depth at quality levels 0-1 only. (5) A unit test wants exactly one shadow-casting PointLight per room; SpotLights are not counted, so one small spot shadow is possible, but watch the frame time.

**Surfaces**

- No normal, bump, roughness or AO map is used anywhere; mat() (kit.ts:21) is colour + roughness 0.85. Add 6-8 generated tiling materials (wood grain, painted wood, plaster, woven cloth, brushed/tarnished metal, paper, plastic, leather) as grey detail maps at 512, shared by all rooms, tinted per use, placed by world position so box UVs do not stretch
- Walls use the same strokes() call in all four rooms (kit.ts:75-91). It imitates brushwork, and the paint pass then paints strokes over it, so no material survives. Textures should hold material; let paint.ts supply the brushwork
- planks() (kit.ts:92-106): 8 boards per 5.1 m tile = 0.64 m boards. Set repeat to give 12-15 cm boards, or draw 24+ per tile, with bevel shadow and nails
- Ceiling is a flat colour (shell.ts:30)
- What survives the oil pass (from the shader, not measured): strokes run over tone differences under about 0.09-0.2 (paint.ts:164); the smallest brush is about 10 px wide at 810 px height (:25), i.e. about 4 cm at 3 m and 7 cm at 5.4 m. So wear and seams need clear contrast and that size, not fine noise. Grain with one clear direction also turns the strokes along it (:142-149), which makes wood look like wood
- Posters are keep-sharp with a flat face (covers.ts:49-56): add paper grain, edge fading, creases there. picture() swaps the map when a real cover loads (kit.ts:71), so put wear in a separate overlay or bump map
- Implementation traps: mergeInto keeps only position, normal and uv (dressing.ts:12-24), so vertex-colour AO or wear data would be lost; dispose frees only m.map (kit.ts:228), so new map kinds would leak

**Shapes**

- box() (kit.ts:28) makes razor edges on everything. A one-step chamfer plus lighter worn edges gives the biggest gain for all furniture; keep plain boxes for tiny parts
- Same door in every room, only the colour differs (shell.ts:52-70): per-room details such as studs, stickers, felt, chalk marks
- Same ladder at the same place (shell.ts:117-125): bolts, flattened worn rung centres, frayed rope or tape per room; hatch frame with thickness and a view of the room above instead of a white square
- Skirting, picture rail and beams are plain bars (shell.ts:43-48): moulded profile, brackets, bolts, one split
- Skirting and picture rail skip the east wall (shell.ts:43-47)
- cases.ts:13-24: give each item a small tilt, depth offset and a spine from an atlas; let the instances cast shadow where the wall is lit from the side
- Side lamps: ship's bulkhead lantern with ribbed glass, wire cage and conduit, not a ball on a box

**Wear**

- Hand-height smudges on doors, bright brass push plate (shell.ts:67), chipped paint at the sill (shell.ts:68)
- Grey track in the floor map between door and ladder in every room
- Rust runs under ladder brackets and lamp backplates (they are at sea)
- Tide-coloured damp at one low corner per room, salt bloom on metal

## corridor

**First.** Give the two fixed lamps a shadow map drawn once, set shadow near to 0.05, halve the hemisphere, and add a generated environment map for brass and iron / Give walls and floor riveted plate textures with normal and roughness maps in place of strokes(). Give the shared door leaves chipped enamel and fix the bright strip above them / Redesign the three lamp types (ceiling, room, red/green sidelight) as real ship fittings with ribbed glass, guards, bolts and conduit

**Light.** FLAT, NO SHADOWS. corridor.ts:140 turns castShadow off for the whole scene, so doors, pipes, rail, wheel and steps sit on the walls with no contact shadow. A HemisphereLight at 1.25 (line 130) lifts every corner. The two ceiling lamps (135) and the under-door light (137) are unshadowed fills. Fix: the lamps at z -2.6 and 2.6 never move, so give both a shadow map drawn once (shadow.autoUpdate=false, needsUpdate on build, in sync() and while a door is opening). That costs almost nothing per frame. three's PointLight shadow camera has near 0.5 and far 500 (kit.throwing, kit.ts:119-124, never changes it), so set near about 0.05 and far about 8, or the cage bars and pipes next to the lamp are clipped out. Drop the hemisphere to about 0.5 so the light falls in two pools with a dark middle. The ceiling lamps (131-134) clip to pure white (sampled max 255,255,255). Lower the emissive, add a frosted glass gradient and let the cage throw bars. METAL LOOKS LIKE YELLOW PAINT: there is no scene.environment, normalMap, bumpMap or roughnessMap anywhere in src. Brass at metalness 0.5 has nothing to reflect. One small PMREM made from a generated gradient room (warm above, dark below), at low intensity, fixes brass and iron in every room. SOURCE OF THE SMOOTH LOOK, ALL ROOMS: kit.strokes (kit.ts:75-91) is the wall, floor, grass, stone and sand texture. It holds random brush dabs, and paint.ts then paints random dabs over it, so all materials end up as the same crosshatch. Replace it with real structure (plates, runs, grain, joints) and let the paint pass supply the brushwork. Estimated from paint.ts:22-26 and 138-139: a feature needs roughly 0.07 local brightness contrast on screen to earn medium strokes, and 0.15-0.2 for fine ones. Fainter or finer detail is painted away.

**Surfaces**

- Walls (39, 43, 45) -> one 1024x512 dab texture is stretched over 8.4 m. Needs welded iron plates about 1.2 m wide: overlapped vertical seams, rivet rows, slight oil-canning in a normal map, two coats of paint (grey above, darker dado below 0.98 m) and a chipped line between them
- Floor (40) -> reads as mud. Needs iron tread plate or bolted deck plates with seams, bare bright metal down the walked line, and grime in the plate joints
- Ceiling (42) -> plain colour '#4a5357'. Needs plate seams, condensation stains and soot above each lamp
- Door leaves (shell.ts:55-63) -> largest flat area in the east and west views, plain colour only. Needs brush-ridged enamel, chips at edge and kick height showing an older coat, a roughness map, and rubbed bright brass round the knob plate. buildDoor is shared by most rooms, so one change pays everywhere
- Lagging (38, 121-125) -> needs wrapped canvas: spiral overlap every 8-10 cm, stitched seam, cracked limewash, brown drip stains below joints
- Runner (54-59) -> the wear ellipses are at alpha 0.09 and barely show. Needs woven rib, worn-through centre, frayed ends, one curled corner and a thickness edge
- South door leaf (106) -> plain '#6a4a3c'. Needs heat-blued and blistered paint rising from the bottom, rust scale and soot fanning from the gap
- North door slab (88-89) -> cold rolled iron with radial scratches where the wheel turns and scrape arcs where the bolts slide

**Shapes**

- Bug, every door: the black backing is 2.06 high (shell.ts:55) but the lintel starts at 2.12 (57), so a pale strip of wall shows above every leaf. It is plain in corridor-2, corridor-4 and aft.png. Raise the plane to 2.12 or make a real transom
- Bug, room plates (72-75): their bottom edge at 2.19 is hidden by the door cap (top 2.225, further forward), so the C and the zigzag are cut off. Raise them about 0.05 or make the cap shallower
- Room lamps (76-78) -> a ball in a flat black box. Make a cast bulkhead lamp: oval flange with 4 bolts, ribbed glass dome tinted the room's colour, two crossed guard bars, conduit running up to the ceiling. Keep part 'lamp' on the bulb mesh (corridor.test.ts:30)
- Red and green lamps (kit.sideLamp, kit.ts:109-116) -> ball on a box in every room. Make a ship's sidelight: half-cylinder screen board, Fresnel-ribbed lens (lathe), hood, bracket and cable
- Ceiling lamps (131-134) -> cylinder in 6 thin rods. Add a cast canopy, domed glass, ring guards, a wing nut and conduit
- Pipes (62-64) run through the beams with rings that hold nothing. Add strap hangers, flanges with bolt heads, one tee and one valve
- Copper and lagging meet at z 0.6 in a flat open disc (visible in corridor-3). Add a tapered cloth collar tied with wire
- Pipe elbows are balls (124) -> use quarter-torus bends with bolted flanges. Red valve wheel (127) is a bare ring -> add spokes, stem and packing nut
- South door (103-111) is a slab in a slab. Add rivet rows, two strap hinges on the left, a lever handle, a kick plate and a raised frame round the 8-hole panel
- Beams and wall ribs (53) are square boxes -> use an I or L profile with gusset plates and rivets (one InstancedMesh)
- Skirting (46) -> add a coved gutter with a drain grating at one end

**Wear**

- The runner is worn most from the four doors to the north steps, where people looked and turned back
- The north door has clean brass where hands tried the wheel and dust on every bolt, so it has been tried but never opened
- Scorch, blistered paint and warm soot get stronger from north to south, which leads you to the engine room
- Rust runs below pipe rings and rail brackets, with a small tide mark on the floor under the red valve
- The handrail varnish is rubbed to bare wood beside each door only
- A few grains of beach sand sit along the skirting near the south door

## aft (engine-room.ts)

**First.** Rebuild the light: fire plus a cool shaft from the sand grille as the two leads, fills cut, furnace and racks casting again, bar shadows on the floor / Split the materials by value: near-black cast iron furnace, charred silver-edged racks, rusty riveted walls, greasy tread floor / Make the furnace the hero: cast front, recessed bed of lumpy coals, ash, and a proper soft scorch on the floor

**Light.** ONE COLOUR, NO DEPTH. Five warm sources (pendant 107, fire 108, two fills 109, hemisphere 106 at 1.15) fall on brown-red materials: wall '#7f5a47', iron '#5e4338', racks '#6e4730', door '#6a4a3c'. Furnace, racks, door and wall share one hue and value, so nothing stands out. FIRE IS NOT THE SOURCE: comment 105 says the embers do most of the light, but the fills and pendant do. The fire has no shadow, and line 111 switches off casting for the racks, gauges and furnace, so the furnace neither sits on the floor nor throws bar shadows. Fix: cut the hemisphere to about 0.4 with a cooler tint, and remove or halve the two fills. Fake the fire's bar pattern with an additive floor decal that flickers with fire.intensity (120), which needs no second shadow lamp. If aft is ever added to the rooms.test.ts list, line 138 allows exactly one casting PointLight. COOL COUNTER-LIGHT: the sand grille (95-96) opens to the beach, so drop a narrow pale blue-grey shaft through it onto the sand heap, with bar shadows and slow dust (still when calm). PENDANT: the shade has castShadow=false (kit.ts:129), so light passes up through it onto the ceiling. The shadow near of 0.5 would clip it even if it cast. Set near to 0.05, let the shade cast and give it an enamel rim. The bulb at emissive 5 (kit.ts:130) clips to a white disc. In aft-2 the lamp also hangs across the top of the east view, so shorten the 0.42 cord or shrink the shade here. The scorched floor (112) is a hard-edged rectangle that reads as a doormat. Use a soft radial alpha stain.

**Surfaces**

- Walls (27-30) -> plate seams and rivets are painted at 0.5 alpha and vanish. Needs riveted boiler plate with a normal map, orange rust bloom at seams, black scale higher up and soot shading towards the furnace
- Floor (31-32) -> the tread bars read as parquet. Needs raised lozenges in a normal map, bright worn tops, black grease between, and wear from door to furnace
- Furnace shell (39) -> flat brown. Needs cast iron: pitted, grey-black, heat-blued round the mouth, white ash dust on ledges. The dark value also separates it from the wall
- Racks (85-91) -> needs charred oak: silvered dry grain at the edges, alligator charring round each hole, soot tongues licking upwards
- Dials (71-77) -> clean cream discs. Needs yellowed enamel, rust spots at the rim, a glass highlight and a brown smoke edge
- Lagging (26, 35) -> same wrapped canvas as the corridor but dirtier, scorched brown over the furnace and torn once to show the pipe
- Lockers (dressing.ts:105-109) -> add dents, a scraped bottom edge and rust from the louvres
- Sand (95) -> grain sparkle, slide ripples and a darker damp core

**Shapes**

- Furnace (38-50) -> a cylinder with a gold ring. Add a cast front plate with a raised arch, hinge lugs for the flap, a damper slide, an ash drawer with handle, clawed feet, stay bolts and a stepped flue collar. Keep the large round mouth
- Embers (42-46) are a flat glowing disc. Put 40-60 instanced lumpy coals in a recessed box behind the bars with cracks glowing between them, and vary the glow per lump
- Flap (48) -> plain disc. Add a cross-braced back, latch, coil handle and a heat-warped edge
- Dials (65-81) -> four identical rings on a black board. Fit bolted flanges, domed glass and shut-off cocks below each one. Turn the bare rods at 81 into pipes with unions and one gauge siphon loop. Give FUEL a bent stop pin
- Racks (84-91) -> a perfect grid. Add a few cracked or missing slats, thicker end posts, brass number tags without text, a broken neck, one stray cork and shards in one cell
- Sand heap (97) -> smooth lathe that looks like a hat. Use a displaced asymmetric cone with a small avalanche fan, scattered grains, sand against the locker foot and a half-buried shell
- Grille (96) -> box bars. Add bolts, a rusted frame and stalactites of damp sand
- Pendant (kit.ts:126-141) -> one zero-thickness cone in every room. Offer 3 lathe profiles with rolled rim, cap, porcelain neck and twisted flex. Here use a dented enamel dish with a wire guard
- Rakes and shovel (99) are sticks and one plate -> add round shafts, a D-handle, rake teeth and a dished blade
- Shelf under the last bottle (56) -> add a bracket scroll and a ring stain where other bottles stood
- Ballast: keep the design. Add only chipped green paint at the bands, a soot shadow under the dome and polished hand wheels

**Wear**

- Every hole in the racks is burnt but soot is heaviest near the furnace side, so the bottles were burned in order
- A path worn bright from racks to furnace, and none to the door
- The FUEL glass is cleaner than the others because someone keeps wiping it to check
- Half-burnt label scraps and grey ash feathering out from the grate, in place of 14 loose tiles (50)
- Sand crust and a pale damp streak below the grille, with rust along that wall seam
- Old bottle rings on the shelf beside the one that is left

## fore (captains-room.ts)

**First.** Low amber sun through the west windows with real mullion shadows across wheel, floor and table, and half the blue fill / Change the all-navy scheme: grained mahogany, boarded and chipped walls, oxblood chair and wooden drawers so furniture stands off the wall / Finish the windows: deep framed reveals, salt-hazed glass, a living grass lip outside, and the shared new sea and sky, with swell coming at you in the north view

**Light.** THE SUNSET NEVER ENTERS. The west view (fore-4) shows a gold horizon but no warm light touches wood, wheel or floor. The only directional light is a blue 'dusk' from the north at 0.7 (95) with no shadow, so it passes through roof and walls. A blue hemisphere at 1.5 (93) flattens the rest to one navy value. Fix: make one low shadow-casting DirectionalLight, warm and amber, come in through the west windows. By kit.SUN the light travels almost parallel to those windows, so turn it to about (-6, 2.4, 5) for this room to get window-shaped patches with mullion shadows on the floor, wheel and chart table. Hemisphere about 0.6. The scene is static apart from the slowly turning wheel, so a 1024 map redrawn every few frames is enough. Wall boxes at 35 and the back wall must cast, but plane() turns casting off (kit.ts:45). A shadow map, not rooms.test, governs cost here because the pendant (94) already casts. Pendant: same shade fault as aft (kit.ts:129 plus near 0.5), so the ceiling above the shade is lit as brightly as the table in fore-2. Red and green lamps bleed on the ceiling with no visible housing. NO GLASS: windows are open holes. TEST LIMIT: ends.test.ts:57-68 requires more than 60% of upper rays from north, east and west to hit a mesh with part 'sea' first, so glass, spray and grass meshes need a no-op raycast or must stay out of that band. ends.test.ts:73 requires the sea shader source of this room and the shore to match apart from the direction sign, so new sea and sky code must stay shared.

**Surfaces**

- Walls (27, 35) -> navy dabs, reads as cloth. Needs painted tongue-and-groove boards: vertical grooves, thick old enamel, chips to a paler coat, salt bloom below the sills
- Woodwork (26: '#5b3b2b') -> one plain brown for sills, beams, wheel, table, chair and frames. Needs mahogany grain along each part, dark end grain and varnish that is glossy in places and grey where salt has lifted it (roughness map)
- Floor (28) -> planks under a flat 30% blue wash. Needs deck planks with black caulk lines, a worn arc in front of the wheel and a faded patch under the windows
- Brass (26) -> needs an environment map, verdigris in joints, and polished lips and knobs
- Windows -> thin panes with salt haze in the lower corners, dried drip lines, faint lamp reflection, one repaired crack
- Chart (61-65) and log (67) -> foxing, fold creases, curled edge, a cup ring and pencil rub-outs along the unfinished line
- Chair cushions (88) and drawer fronts (57) -> both use the wall's blue '#2f4a66', so they disappear into the wall in fore-2 and fore-3. Make the cushion cracked oxblood leather and the drawers wood with brass cup handles
- Ceiling (29) -> plain '#26364a'. Needs boards between the beams and a smoke stain over the lamp
- Oilskin (90) -> cracked waxed cloth with a seam and a pale salt hem

**Shapes**

- Window frames (36-38) are single 5 cm sticks. Add a deep reveal, stepped mouldings, corner knees, brass dogs or a sash strap and a drip rail outside. Mullions could lean slightly outward like a real wheelhouse
- Outside ground (40, 42) -> a flat grey-green slab and 46 hair-thin rods, which reads as a grey band. Use an uneven turf lip with a few hundred instanced bent blades, sea pinks and blown spray, still when calm
- Wheel (47-52) -> spokes and grips are plain rods. Use lathe-turned spokes with beads, a segmented rim with joints and brass plugs, and a stepped hub. Keep the one worn grip (i===1)
- Helm post (48) -> tapered tube on a black box. Make a binnacle with a moulded base, brass collar, rope-wrapped neck and a small lit compass hood. The loose compass at 53 is lost behind the sill rail
- Speaking tube (73-74) -> a straight pole with a ring that looks like an eye. Use a lathe trumpet mouth, a whistle plug on a chain, two swan-neck bends and bolted wall clips
- Bookcase (75) -> the spines are boxes stuck on the front of a solid box. Open the carcass, add a shelf, let books lean at different depths, add raised bands and one gap
- Chair (86-89) -> square boxes. Add curved arms, a buttoned back, tapered pad edges and a proper swivel column with a foot ring
- Oilskin (90) -> a squashed cone with two tubes. Displace folds, and add hood, collar, clasps and empty cuffs
- Chart table (56-57) -> add turned legs, a stretcher, a fiddle rail with gaps, dividers and a parallel rule
- Barometer (99) -> blank dial. Add ticks, a glass highlight and a set hand
- Beams (43) -> two square bars. Add chamfers, knees at the wall and a few hanging hooks
- Stairwell walls (stairs.ts:12) -> plain '#46535b' seen through the south opening. Give them the corridor's plate texture

**Wear**

- Deck worn pale in two foot shapes at the wheel, and only there
- One polished grip on the wheel and dust on the other seven
- The chart is grubby from a finger where the line stops half-way
- The west side is sun-bleached and the south wall still deep blue, with a darker rectangle where a second picture once hung
- Salt crust on the lower panes and sill, thickest on the north side that meets the spray
- A drip stain and a dried puddle under the oilskin
- The chair cushion keeps a dent and the armrest varnish is rubbed off

## shore

**First.** Shared new sea and sky (kit.openSea): swell with crests, streak foam and sun glitter, a visible sun, shaped clouds. Add a near wave mesh with a foam swash on the sand / Redesign the four houses as four distinct silhouettes, each with its own wall and roof material, eaves, recessed windows and steps / Replace the ball lamps with davit lanterns, and rebuild slabs and sand with cracks, tide bands, ripples and a wet edge that the low sun can rake. Limits in shore.test.ts: 6 bottles unobscured from the sea view, bow visible between the houses, house walls clickable

**Light.** SKY: there is no visible sun. In openSea (kit.ts:171-208) the halo at line 189 takes the sky to about (1.31, 0.81, 0.40) at the disc edge, while the disc at 193 is (1.0, 0.76, 0.4), darker than its own halo. Make the disc about 3-4 times brighter and the halo narrower. Clouds (190-192) are soft value noise with little contrast, so paint.ts:144 lays large strokes at random angles and the sky turns to confetti. Needs real cloud shapes: long torn bars near the horizon, a taller bank with lit undersides facing the sun, high streaks and a clear gap round the sun. Bias sky strokes towards horizontal or along the cloud. SEA: it is only a pattern on a 45 m sphere (194-202). Rounded noise blobs give isolated white lozenges, and there is no swell, crest, foam or contact with the beach. SHADOWS: SUN (kit.ts:11) stands about 17.5 degrees high, but the painted sun is at slope 0.075, about 4 degrees, so shadows do not match the sky. Settle at about 8-10 degrees for both. kit.SUN is not used by the lights of the captain's room, but its shader shares the sky. Low sun rakes the flat slab tops and gives one dull dark value (lower third of shore-2), which is exactly where a normal map would show best. ISLAND VIEW: the sun is straight behind you and the hemisphere is 1.6 (203), so house fronts are evenly lit cut-outs. Give deep eaves and recesses, move the light a little further to one side and lower the fill. The shadow box is 26 x 20 m for 2048 px (206-207), so keep that but add a contact stain round each house and post. Unlit lamps are pale balls (110, 145), and lit ones at emissive 3 clip to a white ball. The pale halo round roofs and trees in shore-2 and shore-4 comes from strokes stopping at strong edges (paint.ts:164), so it needs a fix there.

**Surfaces**

- Shelf slabs (39-48) -> brown or grey dabs on perfect boxes. Needs hewn stone: chisel marks, pitting and hairline cracks in a normal map, lichen discs, green algae and a wet dark band at the sea edge, salt white above it, sand in the joints
- Sand (57-72) -> two flat ragged shapes, one inside the other. Needs wind ripples, a glossy wet band with a sky reflection, a wrack line of weed and foam, footprints and pebble drift against the slabs
- Sea -> long swell plus chop from 3-4 summed waves, dark troughs, green light through thin crests, streaky foam trailing off crests, broken sun glitter in place of ovals
- Grass (99) and turf (171) -> dabs only. Needs clump structure, bare soil by paths, salt-burnt tops and a dry windward side
- House walls (118) -> 60 dabs in three tones on a 256 px map. Give each its own material: record shop weathered teal boards, bookshop limewashed stone with exposed corners, screening room chipped red render over brick, workshop galvanised or tarred plank
- Roofs (109) -> plain colours. Needs slate or shingle rows with a few slipped, moss on the shade side and a sagging ridge
- Paths (154) -> plain '#a48e6a'. Needs packed dirt with wheel or foot ruts, stones and grass creeping in from the edge
- Bottles (76-91) -> sand-frosted lower half, salt rings, a bubble or two, a wet highlight
- Fence, signpost and bench (192-196) -> one plank colour '#8a7558' for all. Needs silvered grain, splits and rusty nail streaks
- Doors (109, 141) -> one dark board. Needs planks, a painted colour of its own, and worn thresholds

**Shapes**

- Near water: add a real wave mesh from the sand out to about 30 m, about 128x96 vertices, fading into the sphere. Give phones half that. Add a thin swash sheet that slides up the sand along the same edge formula (59-64), leaves a wet mark and lace foam, and is still when calm
- Sun-side rocks: a few broken blocks and weed at the foot of the shelf for waves to burst on. Keep the dead straight shelf edge (37, 49), which is part of the story
- Slabs -> give chamfered irregular edges, chipped corners, height steps of 3-8 cm and one cracked slab. Loose stones (50-53) are squashed spheres -> displace them
- Record shop (126-129) -> make it a small drum tower with a conical shingle roof, a big record-ring window with groove mullions, a horn-shaped chimney and a hanging disc sign
- Bookshop (130-132) -> tall and slightly crooked: stepped gable, jettied upper floor, book-spine windows of unequal height in a stone bay, a tiny balcony and a book box by the door
- Screening room (133-135) -> a small old picture house: stepped parapet, central fin, projecting canopy with a row of bulbs under it, ticket window, two poster frames. No lettering
- Workshop (136-140) -> saw-tooth roof with north glass, crooked stovepipe with cowl and stays, sliding plank door on a rail, hoist beam, lean-to with timber
- All houses -> stone plinth, gutters and downpipes, sills, recessed glazing with bars, curtain or silhouette in the window, door steps, thick eaves with rafter ends. Gables (120-123) are solid prisms whose black undersides show at the eaves. They are also too close to flat boxes
- Street lamps (143-149) -> a ball on an 8-sided stick. Use a bent ship's davit with a hanging caged lantern, conical cap, collar, foot plinth and ladder bar. Give each home a different glass or shade that hints at its room. Keep lamp.userData.glow = id (148)
- Paths (155-169) -> four ribbons lie on one another and dip under the coarse hill mesh, so the right-hand one breaks up in shore-2. Paint the paths into the hill texture or blend them into one mesh with a soft edge and stepping stones. Remove the square end at the shelf
- Pines (183-186) -> five 9-sided cones each. Use wind-bent trunks, drooping ragged layers and bare lower branches. Bushes (177-179) are balls -> use leafy clumps from instanced cards
- Bow kerb (171-176) -> even boxes in an arc. Vary, sink and tilt them, and let turf spill over
- Log (199) and rope post (198) -> add bark splits, knots, a frayed rope end and a groove worn by the rope

**Wear**

- Tide marks on the shelf: algae, barnacles, wet stone, salt, in that order upwards
- Everything leans and weathers away from the sea: moss on the lee side, bleached paint on the south faces
- A groove worn into the mooring post by a rope that now holds nothing
- Paths to the four houses worn unequally, and the grass growing back over the least used one
- A rust streak seeping from one slab joint above the hidden hull, as a quiet hint. Ask before using it, since it touches the story
- Soot on the slab near the black-mouthed bottles
- Wind-blown sand drifted on the first fence posts and house plinths

## What the tests and budgets pin

- READ FIRST. No test pins triangles, draw calls, texture sizes, colours or a golden screenshot. No test uses frame-time limits. The pins are on names, visibility, framing, animation and disposal.
- tests/unit/scene.ts, DOM stub: scenes are built in Node. The 2D canvas stub returns undefined for every call except gradients, measureText and fillText. getImageData().data, createImageData().data, putImageData round trips, and OffscreenCanvas/Image at build time will throw. Generate pixel textures (normal, roughness, noise) as arrays into THREE.DataTexture, or guard them. No renderer exists when a room is built.
- tests/unit/scene.ts hidden(): raycasts every THREE.Mesh outside the hotspot, whether visible or not, transparent or not. Light cones, dust sheets, grime decals, glass, foam sheets and lamp shades all count as obstruction. Use a no-op raycast on overlay meshes, or THREE.Points/Sprite, or shader effects.
- rooms.test.ts (8 rooms), shadows: exactly ONE PointLight with castShadow per room; autoUpdate false; needsUpdate on every second update() only. Shadow-casting Spot/Directional lights are not counted by the test. Shore, corridor, aft and fore have no such test.
- rooms.test.ts, work walls: covers must be 0% hidden on a 5x5 grid from their view. All cover corners must be within |0.98| at aspect 0.95 (fov 68), 1.1 and 1.6 (fov 58). Anything added inside a 'work:' group, such as thick frames or lamps, moves its bounding box and the test plane.
- rooms.test.ts, other visibility: keeper parts <15% hidden. Hatch <20% hidden and in frame from view 0. The top of a cabinet hotspot (its box) must be below the lowest cover. Composition-room computer within |0.9| and its screen 0% hidden.
- rooms.test.ts, names and layout: views are exactly north/east/south/west; at least 2 hotspots per view; every talk id must be placed and named. Red lamp x < -3 and green lamp x > 3. No Chinese in any fillText, except works' own titles.
- rooms.test.ts, motion: something outside the keeper must change rotation.z over time (the pendant does this today). With calm=true all matrices must be identical at t=1.3 and t=9.1.
- ends.test.ts (aft, fore): the same rules, plus each hotspot <35% hidden and its centre within |0.95|. calm must also freeze PointLight.intensity, so flicker has to stop. Ballast fully in frame. userData.part 'cork' present until the key is taken.
- ends.test.ts, sea: from fore views N/E/W, more than 60% of upper-half rays must hit first an object with userData.part==='sea'; from S exactly 0. Lines and Points can be hit here too. A separate sky dome, cloud cards or wave mesh must also carry part 'sea' or have no raycast.
- ends.test.ts, sea shader: the LAST object with part 'sea' must have userData.astern (+1 or -1) and a ShaderMaterial. The fragmentShader in shore and cabin must be identical except the literal text 'r.xz/len*-1.' versus 'r.xz/len*1.'. Rewriting the shader breaks this unless that text is kept or the test is changed. The meaning to keep: water runs astern, receding from the shore and coming at you in the bow.
- shore.test.ts, structure: views sea/island and an exact hotspot order: [sea, rocks, bottles], then [4 places, lamps, path, bow]. LAMPS order matches places.yaml. Exactly 4 objects with userData.home. Houses must match the map in left/right and near/far, and lie behind you when facing the sea.
- shore.test.ts, lamps: exactly ONE object per lit house has userData.glow=id, none when unlit. A multi-part lamp must tag one part only.
- shore.test.ts, house click: the ray from the eye to the house origin +1.2 m must hit that house first among all hotspots. Porches, lamps or path parts in other hotspots must not intercept it.
- shore.test.ts, bow mound: at least 6 of 9 surface points found and <35% hidden by houses and trees. Taller roofs, chimneys or trees can break this.
- shore.test.ts, bottles: exactly 6 with userData.bottle; soot part on one in every three. Each must be 0% hidden, lie below the horizon and have y > -0.85 on screen. A displaced water or foam mesh over the sand would fail on the CPU ray, even if the shader leaves it flat.
- corridor.test.ts: 8 'keyhole' and 8 'key' parts. A 'lamp' part must be a Mesh whose MeshStandardMaterial has emissiveIntensity > 0.5 only when that room is lit. Doors stay in frame horizontally (|x| < 0.98). Fore stairs rise > 1.2 and match the cabin within 0.2. Only the openable door moves.
- corridor.test.ts, hatch and ladder: one 'hatch' part, 0.9-1.1 wide and < 0.1 high. Ladder top > 2.65.
- model.test.ts and key.test.ts: every key and item stays fully in frame at aspect 0.8 through a full turn. Keys are taller than wide, and each key has a distinct multiset of geometry.type.
- model.test.ts, items: car 4 'wheel' + 1 'lidar', width 0.95-1.05, base within 0.01 of 0, lidar turns once in 3 s. Kotori 2 eyes, 2 braids, 2 flowers, height 0.95-1.05. Midi real black/white key pattern, 0.95-1.05 wide. Headphones 2 cups, 1 plug, height 0.95-1.05.
- rooms.test.ts, story parts: composition-room 'wave' (> 8), 'arm' and 'white' keys (7th differs until the key is found). Workshop sheet must stay a visible PlaneGeometry with a bump > 0.015, then exactly 0 after the key. Kotori leans > 0.08, then 0. Whether's sand rises when talking.
- dressing.test.ts: mergeInto makes one mesh per material, keeps bounds and winding, and needs position, normal and uv on every geometry. The sampled set of dressing adds < 40 scene children, no hotspots, and nothing below y -0.02.
- Disposal: every scene must dispose all geometries, materials and material.map. trackDisposals looks at .map ONLY, and kit.dispose() disposes .map ONLY. normalMap, roughnessMap, aoMap, emissiveMap and uniform textures would leak with tests green. Extend both.
- quality.test.ts: the governor steps after 180 slow frames. The mock device has 4 costs, so LEVELS must stay 4 long (or edit the test). Budget: painted pixels <= 1,000,000 and > 950,000 at 1460x1080; device pixel ratio is ignored. Mobile at 33.33 ms must not drop a level.
- ways.test.ts: door, hatch, ladder and stairs moves have fixed limits. userData.way and the open(k) callbacks on doors and hatches must survive remodelling.
- e2e map.spec: after WebGL context loss and restore plus 700 ms, the centre 20x20 px of the record shop must average brightness > 8. The room must draw in > 90% of frames, and in 40-60% when a panel covers it, so extra passes must follow that skip. data-quality must be '0' initially, and data-ready/data-live are required on model canvases.
- e2e shop.spec: counts outline-green pixels (G>190, R<150, B<190, G>B+50) in the record shop. Hover on Jazzy at (0.37, 0.6) must add > 400; keyboard focus must add > 100. Moving to (0.5, 0.3), which must not be a hotspot, must return to within 100 of the first count. Flickering bright-green highlights would make this flaky. No shader, program, GL_INVALID or THREE console errors allowed.
- e2e general: 15 s per test, 6 workers in parallel, so slow room builds or shader compiles become timeouts. Playthroughs have 100 s.
- ashore-pictures.test.ts and desk.test.ts, file limits: room .webp < 400 KB and .jpg < 300 KB; desk.webp < 450; desk-tall < 250; home.jpg < 300; table.webp < 120 (now 92, tightest); island.webp < 30; item-*.webp < 80. publish.spec: share.jpg is 1200x630 and < 300,000 bytes. In desk.json, 8 things must be clickable at their own point, and in the tall layout none may overlap.

FRAME TIME. Spec: <= 16 ms per room on the owner's present computer; README says that is a laptop with INTEL INTEGRATED graphics and a 3200x2000 screen, not a desktop GPU. README figures (2026-12-29): 1280x720 = 7.4-9.4 ms; 1600x1000@2x = 11.4-14.9 ms. Worst is the bookshop at 13.6-14.9; shore is 11.9-13.3. So full-screen headroom is only about 1-4 ms. Earlier logs the same day in the scratchpad gave shore 16.7-20.2 and contemplation 17.1-18.1 ms at 1600x1000@2x, so the machine is noisy; measure before and after in one sitting. Governor targets: 18 ms desktop, 36 ms mobile. Phones: >= 30 fps wanted, never measured on a real one.

HOW TO MEASURE: npm run build, then node scripts/measure.mjs <place> [seconds]. Places: record-shop bookshop screening-room workshop shore arcade contemplation anime-room composition-room corridor aft fore items. It opens an Edge window with vsync off and prints mean ms and quality level per view. A view that has dropped to level 1-3 is not comparable. It prints no draw calls or GPU timings.

QUALITY LEVELS: 0 = scale 1, samples 3, relief on; 1 = 0.8/3/on; 2 = 0.8/2/on; 3 = 0.65/2/off (also drops the smallest brush). Levels change only the paint pass and render size, NOT lights, shadows, textures or geometry. New costly effects need their own switch from the level.

SCENES NOW (my count in Node, all 8 rooms lit, whole scene before frustum culling): draws / triangles / materials / canvas textures.
record-shop 297 / 40k / 131 / 9
bookshop 408 / 52k / 95 / 10
screening-room 486 / 62k / 64 / 6
workshop 558 / 41k / 94 / 7
arcade 459 / 43k / 88 / 10
anime-room 490 / 98k / 114 / 15
contemplation 382 / 48k / 99 / 14
composition-room 401 / 74k / 94 / 10
shore 178 / 66k / 55 / 12
corridor 439 / 51k / 60 / 8
aft 315 / 71k / 76 / 10
fore 266 / 27k / 100 / 7
Textures total 1.4-4.2 Mpx per scene. JS build is 14-52 ms, excluding real canvas drawing and shader compile.

LIGHTS: 5-8 point/spot lights plus one hemisphere light per scene, all evaluated per pixel. The one shadow lamp is a 1024 cube (up to 6 extra passes) every other frame, with 87-344 casters. Shore redraws a 2048 directional shadow map every frame with 166 casters and 60k triangles. Corridor has no shadows at all.

CHEAPEST ROOM TO SPEND: texture and shader detail inside existing materials; merging static meshes with mergeInto; fewer lights or casters to pay for it. Shore's shadow could be throttled or frozen, since its sun and casters never move.

DOWNLOAD: check-size.mjs counts only scripts and styles named in index.html (179 KB now, limit 500). three.js (about 151 KB gzip), stage, kit and room chunks load later and are NOT counted, nor are images. README on slow net (4 Mbps): title 0.39 MB, then +0.6 MB for the shore, 1 MB and 3 s straight into the record shop. Stored textures would add to those times without failing any check, so generated ones are safer. three.js is 0.188.0. CI runs unit tests, build and check-size only; e2e and measure must be run locally.

### Shared code

- src/rooms/kit.ts makeKit: used by all 12 scenes, src/rooms/model.ts (keys and items), and src/desk/scene.ts (front-page desk of /ashore/). Any change to mat, box, strokes or texture reaches all of them, including the ordinary web pages' pictures.
- src/stage/paint.ts createPaint: used by stage.ts (rooms), modelview.ts (small key/item canvases, each with its own WebGL context) and desk/scene.ts (up to 2200x960 stills). Brush sizes are shares of picture height, so a retuned brush looks different at each size. Desk and models always use LEVELS[0].
- Desk: it builds car, headphones, kotori and midi from src/rooms, plus cover() from covers.ts, strokes() for wall and table, and its own lights. It never runs in the site; only scripts/ashore-pictures.mjs runs it, on the dev server.
- Car, kotori, midi and headphones appear in their room, the item drawer, the desk painting, and item-*.webp.
- kit.pendant: 9 scenes (record-shop, bookshop, screening-room, workshop, arcade, anime-room, composition-room, aft, fore), each with its own shade colour, power and cord length. It is also the shadow lamp and the swinging clue. Contemplation has its own table lamp using throwing(); corridor and shore build their own lamps.
- kit.sideLamp (red west, green east): every scene except the shore. The colours and sides are story clues.
- kit.openSea: shore and captain's room only, opposite directions. kit.sea is a SEPARATE flat shader: windows of record-shop, bookshop and workshop, plus the screening-room screen. A new sea and sky must change both, or windows will not match the outdoors. SUN in kit.ts sets the sun's place in the sky and the shore light.
- src/rooms/shell.ts (walls, floor, trim, doors, clock, hatch, ladder) and dressing.ts (panelling, plants, floor lamps, pipes) are shared by most rooms. The hatch lid maps the room's floor texture through box UVs, so floor tiling must stay continuous over it.
- covers.ts and the alpha rule: scene alpha is the 'keep sharp' mask. Below about 0.55 is fully sharp, above 0.95 fully painted. Covers use opacity 0.5 with NoBlending. New opaque ShaderMaterials (sea, sky) must write alpha 1.
- stage/outline.ts re-renders hotspot meshes with an override material using only standard projection. Vertex displacement in a custom shader will not match the green outline.
- After any room, item, desk or paint change, rerun node scripts/ashore-pictures.mjs [rooms] [items] [desk]. It rewrites public/ashore/img/* and src/ashore/desk.json. It depends on the one-line form 'const x = buildJazzy(kit, spot);' (same for each robot) to hide robots, and throws if that is reshaped.
- public/share.jpg (the link preview) shows the four houses and no script makes it. ashore-pictures.mjs cuts island.webp from it at a fixed crop. If the houses change, retake share.jpg by hand with the same framing, then rerun 'desk'.

## Techniques

Estimates marked [E] were not measured.

### Water

CONTEXT FOR ALL FIVE PARTS
- Installed three is 0.188.0 (package.json ^0.188.0), WebGLRenderer. README's figures come from an Intel INTEGRATED laptop GPU. The shore takes 7.7-8.9 ms at 1280x720 and 11.9-13.3 ms full screen; the bookshop takes up to 14.9 ms full screen. The target is 16 ms and the governor steps down at 18 ms. So full screen has only about 1-4 ms spare, and new work has to be paid for by savings (see LIGHT 1).
- Labels: [S] = from a page listed in sources. [C] = read or calculated from this repo or the installed three. [E] = my estimate, not measured. I ran nothing; check with scripts/measure.mjs.

TODAY [C]
- The sea is painted inside the sky dome (kit.openSea, sphere radius 45) as flat 2-octave noise. It has no geometry, normals, fresnel or foam, and no link to the beach.
- kit.sea is a second, separate shader. It is used by the windows of the bookshop, record shop and workshop, and by the screening-room screen.

1. ONE WATER FUNCTION, TWO CARRIERS
- Write `vec3 water(vec2 xz, vec3 N, vec3 V, float crest, float foam)`.
- Near: a real mesh out to about 35 m. Far: the dome evaluates the same function where its ray hits the plane, at distance D = eyeHeight / -elevation.
- Fade vertex height to 0 between 25 and 35 m so the join does not show. This avoids raising the camera far plane (60). The window planes can call the same function.
- Water level about y = -0.35, so the eye is about 1.95 m above it.

2. MESH
- Polar grid round the eye, rings spaced geometrically from 3 to 35 m. Desktop 160 x 128 = 20k vertices, phone 80 x 64 = 5k.
- Drop any wave shorter than 2 grid edges; full strength from 4 edges up [S: GPU Gems].

3. WAVES
- 4 Gerstner waves in the vertex shader. GPU Gems uses 4 in geometry and about 15 in the ripple texture [S].
- k = 2pi/L, c = sqrt(9.8/k), a = s/k, f = k(d.xz - c t). Offset = (d.x a cos f, a sin f, d.y a cos f). Sum the derivatives for the normal. Keep the sum of s at or below 1 or crests loop [S: Catlike].
- Start values [E]: L = 7, 4.3, 2.6, 1.6 m; s = .16, .14, .12, .10; directions within +/-35 degrees of the shore; time x 0.6. Total amplitude is about .37 m.
- Multiply amplitude by smoothstep(0, 5 m, distance to shore) so the water never cuts through the sand.

4. RIPPLES
- One tiling 256 x 256 mipmapped texture made at load: RG = slope, B = height. Sample it at 2 scales, 2 scrolls each (4 fetches).
- Fade with distance using fwidth(uv). Put the lost slope into the highlight width instead; this is Bruneton's 'geometry to BRDF' idea [S].

5. COLOUR
- F = .02 + .98(1 - N.V)^5. Mix the body colour with the sky gradient along the reflected ray (base gradient plus 1 cloud fetch, not the full sky).
- Body: deep to shallow with exp(-vec3(.45,.09,.04) x thickness) [S: WaterThreeJS].
- Crest glow: mix towards a subsurface green by view angle, sun direction and a wave-peak mask, as Sea of Thieves does [S].

6. SUN GLITTER
- H = normalize(L + V); slope z = -H.xz/H.y; g = exp(-|z - slope|^2 / (2 s2)), with s2 about .004 near rising to about .04 far [E].
- Threshold into 2 tones and keep each glint at least 5 px, so the painter turns it into dabs rather than noise.

7. FOAM: one energy E in 0..1, made of crest + shore + contact
- Crest: J = 1 - sum(s sin f) (small-steepness approximation); foam where J < about .65.
- Trail without a feedback buffer: past = mod(pi/2 - f, 2pi), trail = exp(-.9 past). Pass the undisplaced xz to the fragment shader.
- Contact: rocks, post and island rim, from the shore distance texture in 8.
- Pattern: a baked tiling lace, using iq's true Voronoi border distance (34 cells per texel, so bake it, do not run it per pixel) [S], domain-warped, plus a bubble channel. Plain F2-F1 gives uneven line widths [S].
- Erode it: foam = smoothstep(1-E, 1-E+.25, pattern). Solid breaks into holes, then lace.
- Size [C]: at 8 m the picture has about 91 px/m across but only about 22 px/m in depth. Lace cells must be .4-.8 m; anything finer is painted out.

8. SHORE: SWASH AND WET SAND
- At build, bake a 256 x 128 texture of distance to shore from the same `far` formula that shapes the sand in shore.ts. Extract that formula into one shared function. CPU about 5-10 ms [E].
- Run-up: u = fract(t/8 + .6 noise(alongshore x .15)). Rise during the first 35%, then drain slowly; reach .5-.9 m. Offsetting each stretch stops the beach breaking in unison [S: cozywater].
- Draw a thin see-through sheet with a foam lip on the leading edge and a stranded foam line left behind.
- Wet band stays at the highest run-up and dries over 8-12 s [S: 12 s in sailing-sim].
- Wet material [S: Lagarde]: porosity = sat((roughness - .5)/.4); diffuse x mix(1, .2, porosity) when fully wet; gloss moves only half as far towards smooth. For this picture use about .45 instead of .2 [E]. Apply it to the sand and the first shelf slab.

9. REDUCED MOTION
- calm passes t = 0, so tune every phase so that the frozen t = 0 frame already shows crests, foam and a half-run swash.

COST
- Vertices negligible. About 8-10 fetches per water pixel. On this iGPU +0.8-1.5 ms full screen [E].
- For scale: Ultra-Water, far heavier, spends 1.9-3.0 ms in its water pass on an RTX 3060 at 3.3 MP. cozywater takes 1.1-4.4 ms on an NVIDIA T1200 at 1080p [S].
- Phone or lowest level: 2 waves, 2 ripple fetches, no trail.

LICENCES
- Seascape (Shadertoy) is CC BY-NC-SA: do not copy its code. WaterThreeJS, Ultra-Water and cozywater are MIT. Writing our own is smaller and fits the painter better.

### Sky

TODAY [C]
- openSea has one cloud layer from sine-hash noise, tinted by compass direction and not lit. Cloud edges are too soft to steer the strokes, so the painter falls back to random 'free' angles. That is why the sky looks like confetti (see PAINT 2).
- The visible sun and the light disagree. SUN (5, 4.4, -13) is 17.5 degrees high, but the disc is drawn at tangent .075, about 4.3 degrees. Choose one height, about 8-10 degrees, for the disc, the water road and the shadows. Shadows then become 6-7 times an object's height instead of about 3.

RECIPE: one dome pass, no ray marching
1. Noise from a texture, not from sin(). Bake one tiling 512 x 512 RGBA mipmapped texture at load: R = billowy fbm, G = the same field at higher frequency, B = streaky fbm (stretched about 6:1), A = coverage. It costs about 1.4 MB of GPU memory. Moving octaves at different speeds makes clouds change shape as well as drift [S: iq dynclouds].

2. Three layers, back to front:
   - Cirrus: B channel, long streaks along the wind, thin, high in the picture.
   - Middle rows ('mackerel'): uv = dir.xz / (dir.y + .12), R + .5 G, coverage from A.
   - Low bank near the horizon: sampled in compass angle and elevation, flat base (steep smoothstep below, soft above). This gives the sky a readable silhouette.
   - density = sat((fbm - a)/(b - a)); a sets coverage, b - a sets edge hardness [S: iq]. Use hard edges here, b - a about .08-.15, because the painter needs a line to follow.

3. Low-sun lighting. Sample density again 1-2 steps towards the sun: shade = exp(-k(d1 + d2)). iq counts how many of 4 samples towards the sun lie inside cloud [S]. three r188's own Sky.js does the same with one 2-octave sample offset towards the sun [C].
   - colour = mix(mauve-blue shadow, peach-gold, shade)
   - rim = (1 - density) x pow(max(dot(view, sun), 0), 8) x gold
   - Low sun lights the undersides nearest it; keep the tops and the far side cool.

4. Air: gradient by elevation x facing the sun, a warm glow round the disc, a pale haze band where sky meets sea. Give the water's horizon colour and the haze the same value so the seam softens.

5. Extras in the same pass: broken rays (3 fetches along the line to the sun, only within about 25 degrees of it) and a few first stars opposite the sun.

6. Draw the dome AFTER the opaque objects (depthTest on, higher renderOrder, at the far distance). Hidden pixels then cost nothing. Today it is drawn first.

7. Reduced motion: drift stops at t = 0; nothing else changes.

COST
- 9-12 mipmapped fetches per sky pixel. Today's version makes about 5 noise calls with 4 hashes each. Expect about +0.2-0.5 ms at the 1 MP paint size on the iGPU [E]. Phone: drop cirrus and use one light sample.

ALTERNATIVES
- three/examples/jsm/objects/Sky.js in r188 (MIT) already has sun-lit clouds from a baked mipmapped noise texture: 4 integration steps, about 11 noise fetches at worst, 26 KB of source. It is physically graded and will fight the hand-picked palette. Borrow the method, not the object.
- Sea of Thieves avoided ray marching: opaque cloud meshes with vertex lighting, blurred at quarter resolution, with hard thresholded edges far away [S]. A few such meshes would be another way to get strong shapes, at the cost of an extra target.

### Materials

TODAY [C]
- kit.mat makes flat-colour MeshStandardMaterial at roughness .85. Boxes have perfectly sharp edges. No room uses a normal, roughness or bump map, or an environment map. kit.mat is the single place to change, plus the direct `new MeshStandardMaterial` calls.

FIRST: WHAT SURVIVES THE PAINT [C]
- The picture is capped at 1 million pixels, about 800 rows, so roughly 730/distance pixels per metre. The finest brush is about 5 px wide, and the filter erases anything under about 4 px. Smallest feature worth making:
  - 2 m away: 1.5 cm
  - 4 m away: 3 cm
  - 12 m away (near houses): 9 cm
  - 18 m away (far houses): 13 cm
- An isolated edge needs about 0.12 of display-space contrast to start attracting fine strokes and about 0.19 for full effect.
- So use fewer, larger, higher-contrast marks. Fine grain is wasted. House detail has to be geometry or 10 cm patches; props can carry chips and grain.

RECIPE A: one shared detail texture, made on the CPU at load
- 256 x 256 tiling mipmapped RGBA DataTextures. Being plain arrays, they work in the unit tests, which have no GL.
  - T1: RG = slope of the height, B = height, A = fbm.
  - T2: R = cell/crack distance, G = streaks stretched along v, B = pits/speckle, A = large blotches.
- Storing slope means one fetch gives a normal, with none of the 2x2 blockiness of dFdx bump mapping.
- About 30-60 ms once [E], 0.7 MB for both. Do not let kit.dispose free them; it must free any per-room maps it does not free today (only `map` is freed now).

RECIPE B: patch the standard shader in kit.mat
- onBeforeCompile with a FIXED customProgramCacheKey per family (wood, painted wood, plaster, stone, iron, brass, cloth) so programs are shared. Then renderer.compileAsync(scene, camera) before the room is shown.
- Coordinates: object space in metres (kit's boxes are built at true size), choosing the axis from the object normal. Boxes need 1 projection; only stones, robots' curves and ground need the 3-way blend. Object space keeps wear attached to moving robots.
- Normal by surface gradient: G = slope - N(slope.N); N' = normalize(N - sum of G). Gradients add linearly, and a triplanar blend is the weighted sum per axis [S: zero-radiance]. three's bumpMap already contains Mikkelsen's method and is the quick fallback (3 fetches plus derivatives) [C].

RECIPE C: masks, in this order (edge wear, rust where the coat failed, dirt on top, one global age control) [S: strayspark]
- Edge distance: add an attribute with each box face's size in metres; e = min(uv x size, (1-uv) x size). Exact and nearly free.
- Edge wear: smoothstep(.0, .3, noise - e/width), width 1.5-4 cm near, 8-12 cm on houses. Shows bare wood or metal, lower roughness.
- Peeling paint: p = blotch + .35 edge + .3 height-from-ground term. Paint is present where p < t. A band t-.04..t is the lifted lip: lighter, normal from the slope of p. Under it: old undercoat, then grey wood. Two coats of different colour show age best.
- Dirt: (1 - AO) x blotch near the floor, in corners and under ledges, plus dust on faces with N.y > .3.
- Streaks: from a list of up to 4 drip points per material (sills, bolts, hinges): exp(-dx^2/w^2) x fade down x G channel. Rust orange from iron, dark from sills.
- Rust: orange-brown, roughness .8-.95 [S], metalness to 0, raised normal; stronger near the ground and at joints.
- Salt: pale crust in a wavy tide band 10-60 cm above ground on the seaward side, roughness .95, colour towards #cfd2c6 by about 35%.
- Vary roughness everywhere by +/-.15 with the blotch channel. Under a lamp this breaks the plastic look more than colour does.

RECIPE D: shapes, not only surfaces
- Replace BoxGeometry in kit.box with a chamfered box (one segment: 44 triangles against 12), flat faces keeping their own normals. Chamfer .8-1.5 cm on furniture, 4-6 cm on buildings, clamped to a quarter of the smallest side. One segment with face-weighted normals is the accepted game answer [S: runevision, polycount].
- Hand-made wobble: for boxes over .5 m, 2-3 segments along the length and 3-10 mm of displacement from noise of POSITION only, so duplicated corners move together and no cracks open. Keep it off anything that must line up (doors, hatch, covers).
- Overlapping real pieces on house fronts: boards 14-20 cm wide, shingles in rows with every 7th slipped or missing, sills, brackets, gutters. Use InstancedMesh with per-instance colour and age: one draw call per type.

BAKE OR LIVE
- Live cost is 2 fetches (box) to 6 (3-way) plus maths: about +0.3-0.8 ms on the iGPU over most of the screen [E].
- Bake instead for large still surfaces (walls, floors, ground): the same mask code drawn to a canvas texture at 512-1024 px through kit.texture, plus matching slope and roughness maps. A 1024 RGBA texture with mipmaps is 5.6 MB, so keep to 3-4 per room. Phones and the lowest level: baked only.
- No downloads. Script growth about 6-10 KB gzip for sea, sky and materials together [E].

KEEP
- Covers, screens, lettering and robot faces carry a keep-sharp alpha mask. The patch must pass opacity through unchanged.

### Light

TODAY [C]
- Outdoors: one directional sun with a 2048 map redrawn EVERY frame, plus a hemisphere light at 1.6 that flattens everything. Indoors: one lamp with a 1024 cube shadow (6 extra scene draws every other frame), small coloured lamps, no reflections, no contact shadows.

r188 FACTS [C, read in node_modules]
- PCFSoftShadowMap is gone (warns and falls back). PCFShadowMap is the default and is already soft: 5 rotated samples x hardware filtering, for point lights too; light.shadow.radius sets the width.
- VSM does not support point lights.
- The GTAO, SSAO and SAO passes for WebGLRenderer are no longer in examples/jsm; only WebGPU/TSL node versions remain. So AO has to be our own pass or n8ao (CC0, not installed).
- SunLight (cascaded shadows, addon) says of itself that it is a poor fit for small bounded scenes. Do not use it.

1. PAY FOR IT FIRST: still shadows
- Shore: sun.shadow.autoUpdate = false, with needsUpdate = true when the scene is built and whenever bottles or houses change (sync). This removes a full scene draw per frame and is the main budget for the new sea. Best value of everything here.
- Rooms: the pendant moves slowly, so redraw its shadow every 3rd or 4th frame instead of every 2nd, and only once under reduced motion.

2. SOFTER, COLOURED SHADOWS
- Sun: fit the shadow box to what is visible, 2048, radius 3-5. One texel is 1.3 cm today, so that is a 4-6 cm soft edge. The per-pixel dither is averaged out by the paint filter. No extra cost.
- Break the shadow edge like a brush mark: offset the shadow lookup by 2-4 cm using the detail noise, on ground and walls only.
- Colour: lower the hemisphere to about .7-.9, make shadows blue-violet against the orange sun, and add a faint warm bounce from the ground. Compare against today's exposure.

3. CONTACT SHADOWS: two layers
   a. Built-in, free at run time: at build, compute a vertex value from known geometry (height above floor, distance to room corners, under shelves), or cast 16-32 rays per vertex up to .5 m. Store it as an attribute and multiply INDIRECT light only. Vertex AO by ray casting is a known approach [S]. It needs vertices near the contact line, so split floors into about 25 cm cells. Rays need a spatial index or a tight cap: aim for under 100 ms per room [E].
   b. Screen-space, for robots and props: a half-size pass on the existing depth texture, before the painting.
      - Normal from depth: normalize(cross(dy C, dx C)).
      - Estimator (McGuire): A = max(0, 1 - (2 sigma/s) sum max(0, v.n + z beta)/(v.v + eps))^k, s = 9 spiral samples, then a 7-tap depth-aware blur each way [S]. One small blur should do here, since the paint filter smooths the rest.
      - Radius .35-.5 m. That is 20-30 px at the houses, wide enough to survive the paint. Hairline contact lines do not survive.
      - Apply it in the tone step, before the structure tensor, so strokes follow it. Weaken it where the picture is bright: c *= mix(ao, 1, smoothstep(.5, .9, luminance)). Tint towards a dark warm colour, not grey. AO should not darken direct sunlight [S: iq].
      - Cost: 2.26 ms at 1080p on a GTX 580 for the whole method [S]; n8ao medium .70 ms on an M5 Max at 1080p [S]. At about 250k pixels here, .4-.9 ms on the iGPU [E]. Off on phones and at the lowest level, where (a) remains.
      - The iGPU warning is real: a Codrops project's paint filter alone took 54 ms at 720p on an integrated Intel GPU before tuning, 29 ms after [S].

4. CHEAP ENVIRONMENT LIGHT
- After a room is built, call PMREMGenerator.fromScene(scene, .04, .1, 60, { position: [0, 1.4, 0] }) once: brass, varnish, glass and wet floors then reflect that room's own lamps and window. Outdoors, capture the dome only. Set scene.environment and environmentIntensity about .25-.4, and reduce the hemisphere to match.
- It costs 6 small renders plus filtering, once per room (256 px faces minimum [S]). The caller must dispose the result [S].
- Per pixel: a few filtered lookups on every standard material, about +.4-.8 ms on the iGPU [E]. If too dear, set envMap only on metal, glass and varnish, and give the rest a LightProbe (9 colours, arithmetic only).
- The sea-window planes should be visible in the capture, and glowing bulbs clamped, or fireflies appear.

5. LAMP CHARACTER
- Each lit lamp: a warm pool on the ground (existing PointLight, no shadow), an additive soft halo card facing the viewer (one draw), and a shade that lets a patterned light out through a small texture on the ground plane. Do not add shadow-casting lights.
- Volumetric look indoors: one additive cone under the pendant with noise, faded by depth difference. About .1 ms [E].

ORDER OF VALUE: still shadows > hemisphere/sun balance > vertex AO > environment on shiny things > screen AO.

### Paint

TODAY [C]
- Chain: tone, structure tensor (blurred), anisotropic Kuwahara (radius about 4 px at 810 rows), 3 stroke layers, relief.
- Stroke size at 810 rows, full width x length: about 31 x 93, 15 x 42 and 5 x 19 px. The big layer is laid everywhere; the smaller two only where local contrast ('busy') passes .05 and .11.
- Direction and importance come ONLY from colour contrast. A plain wall and the sky therefore get large strokes at random angles, and quiet texture disappears before any stroke sees it. New materials will look wasted unless the painter changes with them.
- The method follows Hertzmann: large strokes first, small ones only where the painting misses the picture by more than a threshold; lower thresholds keep more [S].

1. A GUIDE IMAGE: one half-size pass, shared with the screen AO of LIGHT 3b
- Input is the existing depth texture only. Output: RG = stroke direction on screen, B = importance, A = AO. Meier's painter used exactly such reference pictures (orientation, size) made from surface normals, slightly blurred so strokes do not jitter [S].
- Avoid a second render target on the main scene; it would touch every three material.

2. STROKES FOLLOW FORM
- From depth get normal N. Direction in 3D: cross(N, up) on walls and round things, so strokes run round a lamp post or a robot's barrel; the downhill line on roofs and ground. Project the point and the point + 5 cm to the screen to get the 2D angle.
- Meier prefers directions tied to the surface over directions that swing with the camera [S]; this construction does that.
- In the stroke vertex shader replace the free angle: f = guide direction, jitter +/-.25 rad (now +/-.75). Keep the colour-edge direction where it is strong (`held`).
- Sky (depth = 1): use a slow horizontal flow bent by the cloud warp field, jitter +/-.2, and start `held` at a lower contrast so strokes wrap cloud edges. Reduce the per-stroke brightness jitter there from .30 to about .12 and the warm/cool jitter from .13 to about .05. This removes the confetti while keeping thick paint.
- Sea: direction along the wave crest, from the colour tensor as now.

3. SIZE BY IMPORTANCE
- importance = max(depth or normal edge, colour contrast, things you can click, distance term for the houses at 8-20 m).
- Big brush: size x mix(1, .55, importance).
- Middle and fine brush: need x mix(1, .45, importance).
- Filter: R = mix(radius, .45 radius, importance), so material texture reaches the strokes.
- Fine strokes: take colour from mix(filtered, original, .5 importance).
- Optional 4th brush for the two best quality levels: long .013, wide .004, cell .0065, need .16, spare 0, about 3 px wide. Tens of thousands of quads, most of them discarded in the vertex shader; +.2-.4 ms [E].
- Leave quiet areas quiet: importance should be high on 20-30% of the picture, or everything turns to noise.
- 'What the Rain Saw' goes the other way and makes distant strokes 2.4 times LARGER [S]. That suits a backdrop, not houses that must be read.

4. MAKE TEXTURE VISIBLE TO THE TENSOR
- That project computes its tensor on compressed colour c/(1+c), so bright lamps do not drown wall texture [S]. Here it already runs on toned colour. Add only a mild local-contrast lift before the tensor: c + .35(c - blur(c)), using an existing blur target.

5. RELIEF
- Keep the bristle relief; it is what makes the oil strong. Let the guide's importance lower it slightly on lettering and faces. A material's own relief must come from scene lighting (normals), not from the canvas light, or the two contradict each other.

6. STABILITY
- Strokes are anchored to view direction, so they are steady when still. Moving foam and glitter will make small strokes pop. Grow and shrink them with the existing smoothstep, use low-frequency foam, and in the sea limit fine strokes to foam and glints. A paint-over video method flickers most in noisy or moving regions [S: Hertzmann and Perlin].
- Do not add temporal reprojection: it erases moving things unless they are drawn afterwards [S].

7. QUALITY LEVELS
- Level 0-1: guide + AO + 4th brush. Level 2: guide without AO, 3 brushes. Level 3 and phones: guide at quarter size, no relief (as now), baked materials, short sea. The governor's four levels can carry this as extra fields in LEVELS. Phones should start at level 2, because the governor only steps down.

8. COST OF THE GUIDE
- Without AO: one half-size pass, 3-5 depth reads, about .1-.2 ms [E]. One extra fetch per stroke vertex: negligible.

ORDER OF WORK I WOULD USE
(1) still shadows, measure the saving; (2) guide image, form direction, calmer sky jitter; (3) sky; (4) sea and shore; (5) kit.mat patch, chamfered boxes, vertex AO; (6) house and lamp shapes at the 9-13 cm rule; (7) environment capture and screen AO only if measure.mjs still shows under 16 ms full screen.

BUDGET CHECK [E], iGPU full screen
- Add: sea 0.8-1.5, sky 0.2-0.5, materials 0.3-0.8, environment 0.4-0.8, AO 0.4-0.9, paint 0.3-0.6 ms. Total about 2.4-5.1 ms against 1-4 ms spare plus whatever the shadow change returns. Not everything fits in every room; outdoors has sea and sky, indoors has environment and AO.

WHAT I COULD NOT CONFIRM
- No measured WebGL 2 times for these recipes on an Intel iGPU, beyond the one Codrops figure.
- Guerrilla's shore-wave talk was not found. The two gamedev.net shader pages refused access (403).
- Contrast thresholds and pixel sizes are my arithmetic from paint.ts, not tests.
