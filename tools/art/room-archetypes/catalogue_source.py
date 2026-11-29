"""Curated A5 design inputs. These classifications are not provider capabilities."""

FAMILIES = {
    'passage-run': ('Passage run', 'Longitudinal enclosure; retain clear height, liquid, obstruction and end conditions.'),
    'cell-service-bay': ('Cell / service bay', 'Finite side enclosure; dry refuge, store and process cell remain different profiles.'),
    'hall-junction': ('Hall / junction', 'Gathering or branching volume; source branch directions and local bundles remain distinct.'),
    'basin-edge': ('Basin / edge', 'Water, pits and islands require finite dry supports; a painted surface supplies no floor.'),
    'vertical-link': ('Vertical link', 'Stair, shaft, chute and ledge are separate capabilities, not interchangeable standing routes.'),
    'frontage-niche-canopy': ('Frontage / niche / canopy', 'Partial enclosure and encounters within a host volume; preserve co-locations.'),
    'open-field-shelf-cliff': ('Open field / shelf / cliff', 'Grown exterior, finite shelf and blocked terminal face; no universal enclosing room box.')
}

# Explicit membership for every selected canonical ID. No name-based fallback.
MEMBERS = {
 'L1': {
  'passage-run': 'Outfall TheCulvertRun TheGalleryOfGrates TheGulley TheRatDrift TheStrainer TheTideFlap',
  'cell-service-bay': 'TheGaugeHouse',
  'hall-junction': 'TheCurdworks TheJunctionVault TheLarder TheStormFront',
  'basin-edge': 'TheCatchbasin TheFoamfall TheRiverMouth TheStreetCatch TheSubwayBreach',
  'vertical-link': 'ExitShaft Maintenance TheRainShaft TheStreetStair',
  'frontage-niche-canopy': 'TheAreaGrate'},
 'L2': {
  'passage-run': 'Gut TheBlackValve TheFatberg TheLostConduit TheRatRun TheSluice',
  'cell-service-bay': 'TheDrumStore TheValvePuzzle',
  'hall-junction': 'Confluence GritChamber ThePumpRoom TheRatKing TheScreeningHall',
  'basin-edge': 'TheBackflow TheCleanPool TheGritTrap TheWeir',
  'vertical-link': 'TheManholeBase TheRisers TheSiphon',
  'frontage-niche-canopy': 'TheStallRow'},
 'L3': {
  'passage-run': 'TheBoneWeir TheChokedArch TheCrawl TheDeadLetterDrain TheDripstone TheSumpGalleries TheTanneryDrain TheVotiveDrain',
  'cell-service-bay': 'TheBrokenSiphon TheLimeVault TheRootCellar',
  'hall-junction': 'TheInscription',
  'basin-edge': 'TheCisternOverflow TheGreatSink',
  'vertical-link': 'TheCorkscrew TheOlderStair',
  'frontage-niche-canopy': 'TheCounterweight TheWarmSilt TheWeepingGrate',
  'open-field-shelf-cliff': 'TheOldOutfall'},
 'L4': {
  'passage-run': 'Gallery TheColonnade TheSluiceFork',
  'cell-service-bay': 'TheArchive TheCatacomb TheReliquary TheSumpVault',
  'hall-junction': 'DeepHub DrownedHall TheBellChamber TheDrownedChoir TheReflectingHall TheSunkenChapel',
  'basin-edge': 'Cistern TheBathhouse TheReflection TheSiltKings TheStillFont TheTombIsland TheUndertow',
  'vertical-link': 'TheDeepWell TheSunkenStair',
  'frontage-niche-canopy': 'TheWeepingArch'},
 'L5': {
  'passage-run': 'TheThroat',
  'hall-junction': 'Hellmouth TheArrivals',
  'frontage-niche-canopy': 'TheIndenture'},
 'L6': {
  'passage-run': 'TheBackAlleys TheGuttering TheHallOfMirrors TheMidway',
  'cell-service-bay': 'TheLostAndFound TheStill TheTill',
  'hall-junction': 'HellMarket HellTavern TheBigTop TheFreakShow TheGames TheMenagerie TheStage',
  'frontage-niche-canopy': 'TheButchersStall TheCageAct TheCarousel TheConfectioner TheFlyOnTheWall TheFortuneTeller TheGaff TheGutterBones ThePuppetShow TheQuietBooth TheSmithStall TheTrinketStall TheWheel'},
 'L7': {
  'passage-run': 'TheBoneLoom TheCloaca TheGullet TheGutway TheLatrine TheMeatRow TheSphincter TheVilli',
  'cell-service-bay': 'TheAbscess TheBirthingDens TheHolding TheMolt TheOrganTrove TheStillborn TheSty TheSurgery',
  'hall-junction': 'TheNavel',
  'basin-edge': 'TheGapCrossing',
  'vertical-link': 'TheChute TheToothWell',
  'frontage-niche-canopy': 'TheBreeder TheFleshcutter ThePrivyShrine TheTallyBoy',
  'open-field-shelf-cliff': 'TheWeepingWall'},
 'L8': {
  'passage-run': 'TheConveyorFork TheForemansWalk TheIntake TheLine TheRenderLock TheRunoff TheTallowFalls',
  'cell-service-bay': 'TheColdStore TheCooling TheTallowStore',
  'hall-junction': 'TheBoilHouse TheCandleWorks TheHooks TheKillingFloor',
  'basin-edge': 'TheGreaseTrap ThePits TheSoapVat TheTallowHeart TheVat',
  'vertical-link': 'TheManway',
  'frontage-niche-canopy': 'TheTally TheVentControl TheWard'},
 'L9': {
  'passage-run': 'TheCastleGate TheFumeCut',
  'cell-service-bay': 'TheSulphurHoard TheVentCache',
  'hall-junction': 'TheCourt TheThroneWard TheYellowHall',
  'vertical-link': 'TheRunback',
  'frontage-niche-canopy': 'TheFumarole TheSolfatara TheTribute TheVentMouth TheVitriol',
  'open-field-shelf-cliff': 'TheBrimstoneShore TheBurningTree TheCanaryCrust TheCinderfall TheCrust TheGypsumWalk TheNineVents TheThinCrust TheVentField'}
}

# A level profile includes forms/enclosure, not just a colour substitution.
PROFILES = {
 'L1': ('municipal-rain', 'Municipal brick and concrete',
        'Low practical culverts, flat utility cells, overhead street light and finite catchbasin lips.',
        [('structure','rain-dark brick / grey concrete','#666e6c'),('surface','silt and tide marks','#8a816a'),('accent','zinc / small rust','#a29f8d'),('atmosphere','cold daylight slashes','#b8c9c8')]),
 'L2': ('civic-contaminated', 'Civic mains overpowered by contamination',
        'Larger brick mains, split ledges, big dry pump hall and separate control closets.',
        [('structure','oxblood brick / dark iron','#60473d'),('surface','oil-black / grey-white grease','#6c6a50'),('accent','dusty rust castings','#a57446'),('atmosphere','muted yellow-green reflected light','#93926b')]),
 'L3': ('old-masonry-lime', 'Old masonry, roots and mineral deposit',
        'Uneven barrel vaults, low squeezes and older stairs; the dry lime bay contrasts with damp drains.',
        [('structure','oversized old stone / brick','#77705b'),('surface','dry lime / dirty flowstone','#b5ac8d'),('accent','iron rust / pale root','#9e7753'),('atmosphere','mineral-cold recesses','#56615a')]),
 'L4': ('drowned-dressed-stone', 'Drowned dressed stone and black water',
        'Columns, drowned halls and separated islands. Raised dry cells must not fill flooded approaches.',
        [('structure','dressed stone / worn columns','#747a72'),('surface','black water / silt','#2c4141'),('accent','bone pale submerged detail','#a0a591'),('atmosphere','cold green reflections','#688e89')]),
 'L5': ('protected-hellmouth', 'Protected Hellmouth anatomy',
        'Keep accepted A1/A2 jaw, local-right side branch, inward primer and corrected rear stairs as one native assembly.',
        [('structure','brick to bone jaw to throat','#9d7760'),('surface','grime / painterly flesh','#795948'),('accent','inscription / iron / burlap','#b49a71'),('atmosphere','accepted warm entry / dark gullet','#594c46')]),
 'L6': ('carnival-timber-cloth', 'Rotten carnival timber and cloth',
        'Canopies and street frontages, enclosed tents, stalls and backstage; keep open and closed forms distinct.',
        [('structure','timber / poles / worn cloth','#75604b'),('surface','grime / torn faded paint','#58534b'),('accent','dull crimson / ochre bulbs','#ab744d'),('atmosphere','warm false hospitality','#b29169')]),
 'L7': ('living-ribs-tissue', 'Living town of rib, bone and tissue',
        'Body-scale channels, sheer flesh chute, ribs and embedded cell walls; no masonry reskin pretending to be a body.',
        [('structure','ribs / stretched tissue','#956b5a'),('surface','wet dark flesh / pale scar','#83564c'),('accent','bone / organ stalls','#c0a28a'),('atmosphere','close warm reflected light','#8c624f')]),
 'L8': ('iron-tallow-industry', 'Iron works and tallow process',
        'Catwalks, process halls and finite vats/ducts; geometry must retain dry versus fluid and high versus low routes.',
        [('structure','black iron / stained masonry','#55524a'),('surface','cream tallow / steam staining','#b4aa88'),('accent','rust / enclosed furnace light','#ab704c'),('atmosphere','white heat / sooty shadow','#827258')]),
 'L9': ('grown-sulphur-depth', 'Grown sulphur mineral depth',
        'Open mineral fields and finite crust shelves become grown halls, furniture and crystalline thresholds.',
        [('structure','grown canary sulphur','#bca34e'),('surface','cream crust / grey cooled tallow','#c4b892'),('accent','blue-hearted flame / dark vent','#4d858a'),('atmosphere','yellow haze / dark fissure','#88805a')])
}

# Evidence classification is explicit. These notes are constraints, not metres.
# Tuple: id, kind, involved canonical IDs, authority, protected local relation.
RELATIONS = [
 ('l1.escape','co-location','Maintenance ExitShaft','source-and-selected-art','One flue; missing reach before rope and ascent after securing it are stages, not separate rooms or an already supplied climb.'),
 ('l1.street-contact','ordering','TheGalleryOfGrates TheAreaGrate','source-and-selected-art','Helper contact stays overhead at the end of the same gallery; not an ordinary floor exit.'),
 ('l1.foam-bay','adjacency','TheStormFront TheFoamfall','selected-art-interpretation','Foamfall is the underground side-bay view; exact shared wall/support geometry is unbound.'),
 ('l1.cheese-bay','ordering','TheLarder TheCurdworks','source-and-selected-art','Broken delivery pallet fronts deeper rat curing bay. No new stock or cleared encounter is supplied.'),
 ('l1.tide-flap','blocked-face','TheTideFlap TheRiverMouth','source-and-selected-art','Retain top hinge/tiny lower gape and barred river edge, not an open human doorway.'),
 ('l2.valves','ordering','TheBlackValve TheValvePuzzle TheWeir TheSluice','source-and-selected-art','Keep control/gate relationship; a changed skin or placement does not solve the valve or drain the initial flood.'),
 ('l2.pump-far-door','ordering','ThePumpRoom TheBackflow','source-and-selected-art','Dry enormous pump hall has a FAR doorway to the separate Backflow basin. Do not shrink it into the LimeVault side bay.'),
 ('l2.fatberg','blocked-face','TheRisers TheFatberg Gut TheDrumStore','source-and-selected-art','Fatberg blocks rising main. Gut keeps same Tallow identity; exact Fatberg/Gut shared volume and rear store approach remain unbound.'),
 ('l3.choke-control','ordering','TheChokedArch TheCounterweight TheLimeVault','source-and-selected-art','Collapsed low choke, separate counterweight side approach and dry lime refuge remain one local system.'),
 ('l3.lime-doors','ordering','TheLimeVault TheDeadLetterDrain TheChokedArch','source-and-selected-art','Near RETURN to ChokedArch is distinct from FAR door to DeadLetterDrain. Native +y is proposed, not a recovered compass direction.'),
 ('l3.small-window','blocked-face','TheVotiveDrain TheWeepingGrate','source-and-selected-art','Terminal stone face with SMALL face-height barred window and unseen kind voice. No full-height gate or side bypass.'),
 ('l3.weir-crawl','ordering','TheBoneWeir TheCrawl','source-and-selected-art','Crawl lies behind the bone weir; initial gathering golem is not a cleared gate.'),
 ('l3.old-outfall','blocked-face','TheOldOutfall','source-and-selected-art','Sealed terminal outfall. No exit is cut into its wall.'),
 ('l3.older-built-grown','ordering','TheInscription TheRootCellar TheDripstone','source-and-selected-art','Older incised masonry, overhead root-fed cellar and mineral flowstone remain distinguishable.'),
 ('l4.island','ordering','TheReflectingHall TheStillFont TheTombIsland TheUndertow','source-and-selected-art','Keep separated island, hidden causeway and black water; art does not supply a dry floor across water.'),
 ('l4.choir-stair','ordering','TheDrownedChoir TheSunkenStair','source-and-selected-art','SunkenStair opens BEHIND the DrownedChoir altar and returns to DrownedChoir; lower arch is fully flooded, not an air-filled onward doorway. This is not the separate SunkenChapel.'),
 ('l4.chapel-well','ordering','TheSunkenChapel TheDeepWell','source-and-selected-art','TheDeepWell is sunk in the separate SunkenChapel floor and returns to SunkenChapel. Preserve that well/chapel relationship without sharing the Choir altar or inventing a chapel/stair alias.'),
 ('l4.sump-approach','ordering','TheSluiceFork DeepHub TheSumpVault','source-and-selected-art','Small dry SumpVault is ABOVE waterline with one return to DeepHub. A raised dry approach/single-ended shell needs its own measurement.'),
 ('l4.reflection','blocked-face','TheReflection','source-and-selected-art','Reflection has no far bank, wall or platform; do not create an exterior walkable landing.'),
 ('l4.l7.face-identity','ordering','TheWeepingArch TheWeepingWall','selected-art-interpretation','Repeated face identity does not mean the same physical location or a shared arch/bucket-man assembly.'),
 ('l5.native','ordering','Hellmouth TheArrivals TheIndenture TheThroat','protected-native','Keep accepted A2 complete composition, primer and stairs, local-right Arrivals and co-located counter. Deeper Throat source boundary lies past side branch, not automatically at jaw.throat art seam.'),
 ('l6.market','co-location','HellMarket TheSmithStall TheTrinketStall','source-and-selected-art','Distinct smith/trinket frontages in the same market, not duplicated market rooms or one merged vendor.'),
 ('l6.backway','return-side-approach','HellMarket TheBackAlleys HellTavern TheFlyOnTheWall','source-and-selected-art','Preserve direct market/alley/tavern backway; Fly is at same barkeep counter, not a second tavern.'),
 ('l6.cage','ordering','TheMenagerie TheCageAct','source-and-selected-art','CageAct is at BACK of Menagerie. Work cage versus escaped-cage exact identity remains unbound; actions retain their separate passage/return semantics.'),
 ('l6.backstage','ordering','TheStage TheGaff TheBigTop','source-and-selected-art','Retain backstage relation and distinct stage/tent source identities; illustration does not certify connections.'),
 ('l7.row','co-location','TheMeatRow TheTallyBoy TheFleshcutter','source-and-selected-art','Vendor details at row and its end retain distinct identities. Fleshcutter is not TallyBoy or Surgery.'),
 ('l7.dens','ordering','TheBirthingDens TheBreeder TheHolding TheMolt','source-and-selected-art','Breeder is same embedded body at Dens; Holding is distinct pen run. HoldingKept capture/system action returns Dens, not a new room.'),
 ('l7.sphincter','ordering','TheSphincter ThePrivyShrine TheNavel TheChute','source-and-selected-art','Retain shrine and inner gate/Navel relationship; sheer Chute is separate from close Gullet ascent and no standing route is implied.'),
 ('l7.gap','ordering','TheGapCrossing TheVilli','source-and-selected-art','High living-warden bridge and LOW ROOFED slot span same tear. Source outcomes return Villi; dynamic destination handling remains explicit.'),
 ('l8.ward','co-location','TheWard TheHooks','source-and-selected-art','Ward work area is by Hooks, sole return. Bespoke encounter is distinct from Tallow/Tally.'),
 ('l8.vat-line','adjacency','TheVat TheLine','source-and-selected-art','Vat sits beside Line; shared native volume remains UNBOUND. Source decline/ending/automatic behavior stays original.'),
 ('l8.press','ordering','TheRenderLock TheTally TheTallowHeart','source-and-selected-art','Preserve press/Tally/Heart gate and initial closed-cycle instant. An empty measured shell does not stop machinery.'),
 ('l8.coldstore','ordering','TheConveyorFork TheColdStore TheVentControl','source-and-selected-art','High guarded gantry and low steam belt lead to SAME ColdStore; VentControl is off catwalk, not a wheel substituted onto fork.'),
 ('l8.arrival','ordering','TheIntake TheManway TheRunoff','source-and-selected-art','Keep grille/drop/sorter, closed one-way Manway cap and Runoff beyond-grille drop/upstream footing distinct.'),
 ('l9.nine-vents','co-location','TheVentField TheNineVents TheVentMouth','source-and-selected-art','Exactly nine major mouths form ONE assembly. Inner ring/lip views are aliases; transitive chain must resolve to VentField, not a second ring.'),
 ('l9.lesser-vent','adjacency','TheFumarole TheVentField','source-and-selected-art','Fumarole has its separate lesser vent. No tenth major vent is added to the nine-vent ring.'),
 ('l9.fire-gate','ordering','TheCastleGate TheNineVents TheThroneWard TheBurningTree','source-and-selected-art','Retain fire gate/cold seam and source prerequisite semantics. Illustrations do not certify a completed sigil or fire crossing.'),
 ('l9.fume-cache','ordering','TheFumeCut TheVentCache','source-and-selected-art','High/low approaches go to SAME niche. High final endpoint support remains UNBOUND; cache original automatic loot behavior is preserved, not replaced by optional pickup.'),
 ('l9.cinder-terminal','return-side-approach','TheCinderfall TheBurningTree TheBrimstoneShore','source-and-selected-art','Cinderfall has a SOLID terminal wall, Tree across RETURN-side basin. Optional physical connector must prove shared/return junction or refuse; no wall opening.'),
 ('l9.shore-runback','ordering','TheBrimstoneShore TheRunback','source-and-selected-art','Closed arrival drop at Shore remains distinct from the worn-hold ascent back to Works.')
]

SPECIAL = {
 'TheWheel': 'Wheel-of-fortune gambling station at the Games row end, with onward LostAndFound and return Games links. The upright wheel object is not a vertical navigation link. Distinct original wagering actions/links are retained; no item or behavior is supplied.',
 'TheGaugeHouse': 'Flat-roof brick cell, high daylight slot and separate utility hatch need a distinct measured profile; not this vaulted shell by material substitution.',
 'TheSumpVault': 'One entry above waterline needs a capped single-ended variant and proven raised approach, not the two-port through bay unchanged.',
 'ThePumpRoom': 'Enormous dry industrial pump hall and far Backflow door need larger scale and separate basin relationship.',
 'TheLimeVault': 'First EMPTY dry 4x6m artist-proposed shell; shelf contents and original rest behavior remain outside this geometric prototype.',
 'TheCinderfall': 'Terminal wall/return-side approach must be preserved. Refuse optional native route unless demonstrated shared return junction exists.',
 'TheFumeCut': 'Two source approaches preserved; final high endpoint support is unbound.',
 'TheReflection': 'No far bank or platform; missing support must never be supplied by a room-sized floor.',
 'TheVat': 'Beside Line, shared physical volume unresolved. Do not bind as an independent box simply to satisfy coverage.',
 'TheGullet': 'L7 close living ascent, distinct from L5 TheThroat and A2 gullet mesh naming.'
}

INITIAL_FORMS = [
 dict(proposalId='dry-masonry-vaulted-bay',references=['TheLimeVault'],stage='measured-early-prototype',
      decision='Return this one example before broadening. Near return/far door remain different source exits.'),
 dict(proposalId='small-dry-flat-service-cell',references=['TheGaugeHouse','TheSumpVault'],stage='design-only',
      decision='Candidate finite floor/wall-panel reuse only. Distinct roof/window/hatch, single-ended cap and elevated approach require separate measured variants; compatibility is not adopted.'),
 dict(proposalId='old-drain-vaulted-run',references=['TheSumpGalleries','TheDeadLetterDrain'],stage='design-only',
      decision='Candidate repeated vault bays and blind closure. Passage height, silt/support and unique branches must be measured first.'),
 dict(proposalId='carnival-frontage-bay',references=['TheSmithStall','TheTrinketStall'],stage='design-only',
      decision='Separate adjacent frontages within one market could reuse timber/canopy modules; no vendor goods/cast in this tranche.'),
 dict(proposalId='finite-industrial-ledge',references=['TheForemansWalk','TheConveyorFork'],stage='design-only',
      decision='Candidate finite dry catwalk supports; high/low routes and machinery clearances require own evidence. No floor across a vat.')
]
