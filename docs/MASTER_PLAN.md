# EMBERWAKE - Story Game Master Plan

> Generated from `Pixel_Crawler_Free_Pack_Story_Game_Master_Plan.docx` by
> `tools/docx_to_md.py`. The .docx remains the source of truth; this copy exists
> so the design can be read and diffed alongside the code.

PIXEL CRAWLER

## Story Game Master Plan

Free Pack 2.11  -  Asset-Grounded Vertical Slice / Act I

WORKING GAME TITLE

EMBERWAKE

A top-down story-driven action RPG about a quiet village, a broken ward, and two enemy factions that are not what they first appear to be.

The ZIP's Tavern mock-up is strong enough to anchor the opening hub interior and shows how dense, hand-authored rooms should feel.


> **CORE DECISION: Do not make the free pack a random open sandbox. Build it as a complete 3-4 hour Chapter One with a beginning, escalating middle, climax, ending, and a clear doorway for the later Pixel Crawler packs.**


## 1. What Is Actually In The ZIP

I inspected the uploaded "Pixel Crawler - Free Pack 2.11.zip" directly. The archive contains 486 ZIP entries: 372 actual files made up of 181 PNG files, 190 Aseprite source files and one terms file. The plan below is built around those real assets, not assumed content from paid packs.

| Asset group | Verified contents | Best use in this game |
|---|---|---|
| Player body | 14 animation groups: idle, walk, run, hit, death, slice, pierce, crush, collect, carry idle/walk/run, fishing and watering. | A real gameplay tutorial can teach movement, chores and three melee attack styles before the first danger. |
| Enemies | Orc, Orc Rogue, Orc Shaman, Orc Warrior; Skeleton Base, Mage, Rogue and Warrior. Each has idle/run/death sheets. | Two readable factions with four combat roles each. Great for staged encounters and a faction-story twist. |
| Named NPC art | Knight, Rogue, Wizard; Peasant; two tavern worker sets. | Six recurring story characters. Tavern workers should mostly stay side-facing because their animation coverage is intentionally limited. |
| Buildings/interiors | Walls, roofs, shadows, interior walls/props and a full Tavern mock-up. | A proper village hub with enterable interiors rather than a flat overworld only. |
| World art | Floors, walls, dungeon tiles, wall variations, water, trees, vegetation, rocks, farm props, furniture, tools, resources, meat, pans, esoteric items. | Village -> farm -> river/forest -> makeshift camp -> crypt can all look distinct without changing art style. |
| Stations | Alchemy, anvil, bonfires/fire/smoke, butchery, cookers, grills, furnace sets, sawmill levels and workbench. | A story-linked town restoration/crafting arc. These assets should visibly change the hub as the plot progresses. |
| Weapons | Wood, Bone and Hands sprite sheets. | Start unarmed/wooden, then unlock bone gear. Map Slice/Pierce/Crush to weapon families. |
| Mock-ups/source | Tavern PNG; Castle Entrance and other source-only Aseprite content. | Use as composition reference. Do not bake the Tavern PNG in as the level background; construct it from real tiles/props. |


### Important limitations discovered

- The base player is a body layer, not a finished clothed hero. For production, create one compatible tunic/hair/outfit overlay across the player sheets or replace the visual layer when a later pack supplies one. The current body is perfectly usable for implementing mechanics.
- The eight enemy archetypes contain idle, run and death sheets, but no dedicated attack animation folders. For the first build, attacks must use readable code-driven lunges, recoil, flashes, projectiles and ground telegraphs. Later, bespoke attack sheets should replace the temporary motion.
- The Knight, Rogue and Wizard NPCs likewise have idle/run/death, not combat sets. Keep them as story NPCs during the free-pack chapter; do not promise fully animated AI companions yet.
- There is no complete final-game UI/audio suite in this archive. Build functional clean UI separately and treat music/SFX as a later audio pass.
- The terms file allows alteration and commercial project use, but the raw assets themselves may not be resold as an asset product.

## 2. Game Vision

| Pillar | Rule |
|---|---|
| Structured, not dumped in | At every point the player knows who they are helping, why they are going somewhere and what event will move the story forward. |
| Hand-authored world | No procedural map generation for the main story. Every road, room, encounter and reveal is deliberately placed. |
| Village matters | The hub is not a menu. NPC locations/dialogue change, stations are restored, damage appears after attacks, and the final siege happens in places the player learned during the opening. |
| Combat has purpose | Slice, Pierce and Crush are not three identical buttons. Enemy types and objectives make the player deliberately swap approaches. |
| Quiet before danger | The first 15-20 minutes are life in the village: carrying, watering, collecting, fishing and cooking. The attack lands harder because the player has already lived there. |
| Expansion-ready | Each later Pixel Crawler pack becomes a new region/Act connected by story, rather than replacing the free-pack content. |

Target format: top-down 2D action RPG, single-player, story-first, approximately 3-4 hours for the Free Pack chapter. The finished multi-pack game can grow to 8-12+ hours without reworking the foundation.


## 3. Story Premise  -  EMBERWAKE

Briarhollow is a small settlement built around an ancient stone ward. The villagers barely think about it anymore; the ward is simply part of the town, like the mill, tavern or river. Every autumn the old bell above the crypt is rung, and the dead remain below.

On the morning the game begins, the player is not a chosen hero. They are an apprentice helping keep Briarhollow running. During an ordinary day of errands, an orc raiding party strikes the south fields. The village assumes the orcs broke the ward. Hours later, skeletons rise from graves inside the village boundary  -  proving the threat came from somewhere the orcs could not have reached.

The player, Captain Rook, the outlaw scout Sable and the scholar Orin gradually discover that the orc band is fleeing the same undead force. Someone has deliberately removed the ward's 'Ember Seal' and manipulated both sides into fighting over it. The free-pack story ends with the seal restored, Briarhollow saved, and evidence that the theft was only the first move in a larger plan.


### Main cast mapped to verified sprites

| Character | Asset | Story function |
|---|---|---|
| Player | Body_A animation set | Village apprentice who becomes Briarhollow's field Warden. Name can be chosen by player. |
| Mara Vale | Peasant_A | Player's guardian/farm owner. Emotional anchor; teaches the opening chores and gives the player a reason to defend the village. |
| Captain Rook | Knight | Guard captain. Teaches combat. Initially blames the orcs and must confront his own certainty. |
| Sable | Rogue | Scout/smuggler who moves beyond the village rules. Finds evidence that the orcs are being manipulated. |
| Orin | Wizzard | Scholar and alchemist. Explains the ward, opens the crypt investigation and restores the alchemy station. |
| Nella | Tavern_A | Tavern owner. Gives early carry/cooking tasks and becomes the village's civilian coordinator during the siege. |
| Bram | Tavern_B | Cook/barkeep. Food buffs, rumours and one short character side quest. |
| Redtooth Exiles | 4 Orc archetypes | Not a monolithic evil faction: scouts, warriors and rogues are desperate raiders; the Shaman has been corrupted by the stolen seal. |
| The Hollowed | 4 Skeleton archetypes | The true immediate supernatural threat. Their class mix mirrors the orc roles and escalates dungeon difficulty. |


## 4. Complete Free-Pack Chapter Flow


> **PLAYER EXPERIENCE RULE: the main objective should never be 'explore until something happens.' Every mission starts with a named person, a concrete reason, a destination, and a visible completion event.**

| Mission | Time | Exact story beat | Primary asset payoff |
|---|---|---|---|
| PROLOGUE  -  "Morning Bell" | 15-20 min | Wake in the Tavern upstairs. Speak to Nella. Carry a food sack from storage; walk to Mara's farm; water three crop rows; collect vegetables/herbs; fish once at the river; return food to the tavern. The player learns interaction, inventory and the village layout before seeing combat. | Carry, watering, collect, fishing, farm props, water, tavern/interior, food/pan assets. |
| Q1  -  "Wooden Lessons" | 10-15 min | Captain Rook asks the player to bring wood from the sawmill, then trains them beside the workbench. Unlock Slice first, then Pierce and Crush with wooden weapon variants. End with a short harmless target trial. | Wood weapons, sawmill, workbench, carry/run, Slice/Pierce/Crush. |
| Q2  -  "Smoke in the South Field" | 20-25 min | The alarm bell interrupts training. Orc scouts hit the farm. Follow Rook, rescue Mara, defeat a small Orc/Orc Rogue group, then chase one survivor toward the forest. First real combat occurs in a place the player just helped maintain. | Orc + Rogue, farm, vegetation, rocks, bonfire/smoke, hit/death. |
| Q3  -  "The Corpse at the Ford" | 20-25 min | At the river crossing, Sable shows the player an orc corpse carrying a bone charm marked with the same symbol as Briarhollow's ward. Search the wooded road and recover three clues. A Skeleton Base ambush proves the dead are active outside the crypt. | Forest/water, resources, Bone weapons, Skeleton Base, Rogue NPC. |
| Q4  -  "The Grave Door" | 30-35 min | Orin opens the sealed cemetery passage. Enter the first hand-built dungeon. Fight Skeleton Base/Rogue, then introduce Skeleton Mage. Use dungeon props and esoteric items to tell the history of the ward without a text dump. Recover a broken seal fragment. | Dungeon tiles/props, esoteric set, skeleton roles, Wizard NPC. |
| Q5  -  "Redtooth" | 30-35 min | Rook wants to retaliate against the orcs; Sable insists on reconnaissance. Travel to a makeshift camp built from wood, crates, bonfires and bone gear. The player learns the orcs are refugees from an undead incursion. Their Shaman stole the Ember Seal after hearing a mysterious voice promise protection. | All four Orc roles, bonfires/fire/smoke, wood/bone props, camp layout. |
| Q6  -  "Reforge the Hearth" | 30-40 min | Return to Briarhollow with the broken seal. Orin says it can only be restored by rebuilding the old craft chain. This is a guided story sequence, not a grind: repair sawmill -> process material at furnace -> shape it at anvil -> bind it at alchemy table -> prepare a warding meal/tonic in the tavern kitchen. | Sawmill levels, furnace, anvil variants, alchemy tables, cooking/butchery/grill/cooker, animated pans. |
| Q7  -  "Night of Bones" | 25-30 min | A scripted night siege attacks the village in three waves. Wave 1: south farm. Wave 2: workshop row. Wave 3: tavern square. NPCs relocate and react. The player defends spaces learned in the Prologue, making the world feel authored rather than disposable. | Village assets reused with new state; all skeleton archetypes; bonfires/smoke; NPC state changes. |
| FINALE  -  "Below the Bell" | 30-35 min | Descend to the deepest crypt. Multi-phase encounter: corrupted Orc Shaman controls skeleton waves; destroy three ward anchors to interrupt him; final phase releases a Skeleton Warrior champion. Restore the Ember Seal. The unseen manipulator escapes through a newly revealed passage, leaving a symbol tied to the next pack/region. | Orc Shaman/Warrior, skeleton Mage/Warrior, dungeon/esoteric, boss telegraphs, restored ward state. |
| EPILOGUE  -  "First Light" | 10 min | Walk through repaired Briarhollow at dawn. Every core NPC has new dialogue. Mara's field is safe, the workshop operates, the tavern is full again. Rook formally names the player a Warden. Sable places a foreign map fragment on the table: the route to the next Pixel Crawler world. | All hub assets in their repaired state; calm NPC placement; expansion hook. |


## 5. Opening 20 Minutes  -  Exact Player Sequence

1. Fade in on the upstairs Tavern room. On-screen objective: "Go downstairs and speak to Nella." Only movement and interact are enabled.
1. Nella asks for a grain sack from the storage room. The sack is a real carry object; picking it up switches the player to Carry_Idle / Carry_Walk / Carry_Run.
1. Deliver the sack to the kitchen. Bram is using animated pan/cooking props. He asks the player to take fresh vegetables from Mara's farm.
1. Outside, the camera briefly widens to reveal Briarhollow. Do not open every path yet: Captain Rook blocks the east road until training is complete.
1. Mara teaches watering on three marked crop patches, then Collect on mature produce. Only three interactions are required; do not make the player farm a whole field.
1. At the river, a short fishing task teaches a timing interaction. One successful catch is enough. A distant crypt bell rings once even though nobody pulled it  -  the first story unease.
1. Return through the square. Rook invites the player to the training yard. This is the first point where the combat HUD appears.
1. After the three wooden-weapon lessons, smoke appears over the farm and the objective instantly changes to "Get to Mara." The tutorial becomes the story rather than ending in a menu.

## 6. World Structure and Maps

Use a compact connected overworld with authored transitions. The player should be able to mentally learn Briarhollow in minutes. Later packs can connect through locked roads, bridges, gates or travel points without changing this layout.

| Map | Purpose | Visual identity | Story changes |
|---|---|---|---|
| Tavern / rooms | Opening, food, rumours, safe social hub. | Warm floors, dense furniture, kitchen, meat, pans, beds. Rebuild from tiles using the supplied Tavern mock-up as composition reference. | Empty at dawn -> refugees gather after attack -> command centre during siege -> celebration in epilogue. |
| Village square | Central navigation and NPC convergence. | Building walls/roofs, signs, vegetation, workshop stalls. | Normal -> damaged/smoke -> barricaded -> repaired. |
| South farm | Life tutorial and first combat. | Farm crops, fences, soil, scarecrow, water nearby. | Productive -> raided -> defended in siege -> restored. |
| Workshop row | Progression and visible restoration. | Workbench, sawmill, furnace, anvil, materials. | Several stations inactive -> restored one by one during Q6. |
| River ford | Fishing, clue scene, first skeleton encounter. | Water tiles, stones, reeds/vegetation, trees. | Peaceful opening -> corpse/clue scene -> safe shortcut after investigation. |
| Eastwood road | Travel/combat corridor; teaches encounter pacing. | Dense tree variants, rocks, vegetation, campfires. | Orc patrols first; later mixed skeleton threat. |
| Redtooth camp | Faction reveal. | Makeshift wood/bone structures, resources, multiple bonfires, smoke. | Hostile perimeter -> dialogue/temporary truce after objective. |
| Old cemetery / crypt | Primary dungeon. | Wall/dungeon tiles, tomb-like props, banners, esoteric objects. | Locked -> opened by Orin -> partially cleared -> final route unlocked. |
| Seal chamber | Finale. | Most esoteric props, banners, ritual markers, fire/smoke. | Corrupted -> anchors destroyed -> restored after boss. |


## 7. Core Gameplay Systems


### Combat: three attack languages from the real player sheets

| Style | Animation | Gameplay role | Enemy logic |
|---|---|---|---|
| SLICE | Slice_Base | Fast arc; best general crowd control; low stagger. | Strong into light Orc/Rogue mobs. |
| PIERCE | Pierce_Base | Narrow reach/commitment; armour penetration; safest poke. | Best answer to Orc Warrior or guarded targets. |
| CRUSH | Crush_Base | Slowest; highest stagger and posture damage. | Explicitly strong against Skeletons so the player has a reason to change weapons. |

- Hands sheet: use for the first few minutes, tavern interaction pose support, or a tiny optional fistfight/training state. Do not make unarmed combat a full fourth build unless it adds value.
- Wood sheet: tutorial and early-game weapons. Bone sheet: first meaningful loot tier from Q3 onward.
- Avoid a giant loot rarity system in Chapter One. Give a few authored upgrades tied to quests so every weapon matters.

### Enemy roles using the eight verified archetypes

| Enemy | Behaviour (works without bespoke attack frames) | Telegraph |
|---|---|---|
| Orc | Basic chase -> short lunge -> recoil. | Body flash + 0.25s wind-up + dust arc. |
| Orc Rogue | Circles player, quick dash strike, retreats. | Side-step pause + direction marker. |
| Orc Warrior | Slow frontal charge / heavy contact hit. | Longer wind-up, ground line, louder impact. |
| Orc Shaman | Ranged sigils, summon zone, buffs nearby orcs. | Ground rings/projectile effects; minimal sprite motion required. |
| Skeleton Base | Simple swarm/lunge, low health. | Rattle wind-up and small forward pull. |
| Skeleton Rogue | Fast flank/dash. | Blink/flash before dash. |
| Skeleton Mage | Projectile + delayed ground circle. | Bright rune/ground telegraph. |
| Skeleton Warrior | High health, slow slam/charge; elite/final champion. | Large danger cone and long commitment. |


### Non-combat systems that should remain meaningful

- Fishing: short timing interaction, introduced in the Prologue; later used for one optional food quest. No fishing grind.
- Watering/collecting: used to create attachment to Mara's farm, then shown damaged after the raid. This is narrative interaction, not a farming simulator.
- Carry: used for grain, logs and one wounded-villager/rescue beat if animation alignment works. It makes the town feel physical.
- Crafting: deliberately linear in Chapter One. Stations unlock via story and are used for a small number of named recipes/upgrades.
- Bonfires: checkpoints/rest points outside the village. They refill health and save, but should not respawn the whole world in a Soulslike fashion unless deliberately desired.

## 8. The Hub Restoration Arc

The station art is one of the strongest parts of this free pack. Instead of hiding it in a generic crafting menu, make the workshop physically evolve. This gives visible progress without needing more biomes.

| Story stage | Hub change | Gameplay unlock |
|---|---|---|
| Start | Workbench exists; sawmill/furnace/anvil are inactive or visibly damaged. | Wooden weapon training only. |
| After Q2 | Sawmill repaired / Level 1 state. | Process rescued timber; basic wooden upgrades. |
| After Q4 | Furnace lit and smoking. | Refine metal/stone story material. |
| During Q6 | Anvil restored, then upgraded visual. | Forge the Ember Seal housing + one weapon improvement. |
| During Q6 | Alchemy table activated with Orin. | Bind seal fragment; unlock one tonic. |
| Before siege | Kitchen/grill/cooker/butchery are active; villagers prepare supplies. | One pre-siege food buff choice. |
| Epilogue | All stations lit/active; NPC positions show the village functioning again. | Free roam / optional post-chapter tasks. |


## 9. How To Prevent The 'Thrown Into A Game' Feeling

- Use one primary quest at a time. Side quests are introduced through named NPC conversations, never through a wall of icons.
- The current objective always appears in plain language: person + action + destination. Example: "Bring the grain sack to Bram in the tavern kitchen."
- New mechanics unlock inside story scenes. Combat HUD does not appear until Rook trains the player. Alchemy UI does not exist until Orin restores the table.
- Roads unlock as the story needs them. Early physical blockers should be believable NPCs, repairs, gates or danger  -  not invisible walls.
- After every major quest, return the player to a changed hub for 2-5 minutes of dialogue and visual payoff before the next departure.
- Every main NPC updates dialogue after each chapter. No NPC should repeat the same greeting after the village has just been attacked.
- Major dungeons are hand-authored 10-20 minute sequences with a clear entrance, midpoint, shortcut/checkpoint and climax.
- Cutscenes should be short in-engine sequences: camera pan/zoom, actor walk, dialogue, environmental animation and control returned quickly.

## 10. Optional Content  -  Small, Character-Led, Never Filler

| Side quest | Unlock | Content | Reward |
|---|---|---|---|
| Catch of the Day | After Prologue | Bram asks for a river fish before the roads become unsafe. | Healing meal recipe / minor max-health food. |
| The Broken Mill | After Q2 | Help Mara recover lumber and get the sawmill running. | Sawmill visual upgrade + wood weapon improvement. |
| Bitter Green | After Q4 | Collect a rare herb near the ford for Orin. | One reusable/limited combat tonic. |
| The Lost Ledger | After meeting Sable | Recover a tavern ledger taken during the raid; reveals Sable once owed Nella money. | Character dialogue, coin, relationship beat. |
| Names on the Wall | Before Finale | Inspect crypt/dungeon markers and return three names to Rook. | Lore scene; cosmetic memorial change in epilogue. |


## 11. Expansion Architecture For The Other Pixel Crawler Packs

The free pack should be coded as Region 01: Briarhollow. Every later pack becomes another Region with its own map set, enemy roster, local story and one major mystery clue. The player keeps the same quest system, combat controller, dialogue framework, save data, inventory and hub logic.

| System to build once now | Why it matters later |
|---|---|
| Region/Scene registry | New biome packs plug in as Region_02, Region_03, etc. without hardcoding story travel. |
| Quest state machine | Each Act can have linear mission chains plus small optional branches. |
| NPC story-state dialogue | Existing Briarhollow characters can gain new lines when later regions change the world. |
| Enemy data definitions | New pack enemies inherit the same health, damage, telegraph, drop and faction framework. |
| Weapon/attack data | New weapon sheets add to Slice/Pierce/Crush or introduce a new class without rewriting the player. |
| Craft station interface | Later recipes reference the same physical stations or region-specific equivalents. |
| Save flags | Store chapter completion, NPC states, station upgrades, side quests, unlocked roads and collected story clues. |


> **Best expansion reveal: the foreign map fragment in the Epilogue becomes the literal selector/route into the first paid Pixel Crawler world you add later. No retcon is needed.**


## 12. Art / Implementation Rules For An AI Coding Agent

These rules should be placed near the top of any Cursor/Claude/agent build brief so the project does not drift into generic placeholders.

- Use the supplied pixel art as the visual source of truth. Do not replace characters, tiles or props with circles, capsules or generated vector icons in any player-facing build.
- Use point/nearest-neighbour filtering, no texture smoothing, no lossy compression and integer camera scaling where possible.
- The environment art is based around a small pixel grid; keep world scale consistent. Do not arbitrarily scale individual props by fractional values that blur pixels.
- Build maps from tiles/props. Do not use the Tavern mock-up PNG as a giant static background.
- Slice sprite sheets using their actual frame cells. Many player sheets are 64 px tall and are laid out as 4, 6 or 8 frame sequences; verify each sheet rather than assuming one universal count.
- Keep Tavern_A and Tavern_B mostly behind/around the bar because their supplied movement is side-oriented; this turns an animation limitation into believable staging.
- Do not make Knight/Rogue/Wizard combat companions until attack animation coverage exists.
- For enemies without attack sheets, use temporary translation-based lunges/projectiles with obvious wind-up and recovery. Never make attacks instant or unreadable.
- No procedural quest generation, random objective text or open-world 'go do anything' design in the main campaign.
- Every feature is implemented only when the story first needs it. Do not build an enormous crafting/skill system before the opening chapter works.
- After each quest milestone, test from a fresh save and from the previous checkpoint before implementing the next quest.
- Maintain a single GameState/SaveState source for quest flags and world changes so destroyed/restored props and NPC positions persist correctly.

## 13. Development Order  -  Build Without Breaking The Project

| Milestone | Definition of done |
|---|---|
| M0  -  Asset import | Import/slice tiles, player animations, NPCs and enemies. Pixel-perfect camera. Make a simple test room only. |
| M1  -  Player foundation | Movement, collision, interact, health/hit/death, Slice/Pierce/Crush, carry state, collect, watering and fishing hooks. |
| M2  -  Tavern + farm vertical slice | Build Tavern and South Farm. Implement Nella/Mara dialogue and the full non-combat Prologue. |
| M3  -  Combat tutorial + raid | Workbench/sawmill, wooden weapons, Rook training, Orc/Orc Rogue AI, Q2 attack sequence. |
| M4  -  Exploration + first undead | River ford, forest road, Sable, clue interactions, Skeleton Base/Rogue/Mage. |
| M5  -  Crypt dungeon | Dungeon tiles, checkpoint, gates, esoteric storytelling, Orin and Q4. |
| M6  -  Orc camp + faction reveal | All Orc roles, camp encounter scripting, Shaman behaviour and dialogue/cutscene logic. |
| M7  -  Restoration chain | Sawmill/furnace/anvil/alchemy/kitchen visual states and the guided Q6 crafting sequence. |
| M8  -  Village siege | Chapter-state map variants, NPC relocation, three wave defence sequence, failure/restart conditions. |
| M9  -  Finale + Epilogue | Seal Chamber, multi-phase boss logic, ending cutscene, repaired hub, next-region hook. |
| M10  -  Polish pass | VFX/SFX/music, menus, accessibility/options, hit feedback, particles, save robustness, controller/mobile considerations if required. |


### Hard milestone rule


> **Do not begin M4 until a new player can start from the title screen, complete the entire Prologue, receive Rook's training, survive the farm raid, save, quit, reload and continue correctly. The opening is the foundation of the whole game.**


## 14. Free-Pack Chapter  -  Definition Of Done

- Title screen -> New Game -> opening scene works without developer intervention.
- Player is introduced to movement, interaction, carry, collect, water, fish and combat through story tasks rather than pop-up menus alone.
- Briarhollow contains at least the Tavern, square, farm, workshop row, river route and crypt entrance.
- All three attack animations have a gameplay reason to exist.
- All eight enemy archetypes appear in authored encounters with different roles.
- Knight, Rogue, Wizard, Peasant and both Tavern NPC sets have named story functions.
- The main station groups appear in the world and the restoration chain visibly changes the hub.
- The player experiences at least one short dungeon, one faction reveal, one siege and one multi-phase final encounter.
- The chapter has an actual ending scene, not 'more content coming soon' immediately after a random fight.
- The epilogue leaves Briarhollow in a satisfying state while opening a clean narrative route into the next asset pack.

## 15. Bottom Line

The Free Pack 2.11 is not, by itself, a finished commercial RPG art library: the player needs a final clothing layer, enemy attack animation coverage is limited, and final UI/audio/boss art will need supplementation. But it is unusually strong as the foundation for a real, authored first chapter.

Its biggest advantage is not simply the number of sprites. The pack contains the exact ingredients needed for a story arc that moves from ordinary village life to danger: farming, fishing, carrying, crafting stations, tavern interiors, civilian NPCs, two four-role enemy factions and dungeon art. Designing around those strengths gives the player a reason to care about Briarhollow before they are asked to save it.


> **Recommended next step: build EMBERWAKE's Prologue + Q1 + Q2 as the first vertical slice. If those first ~45 minutes feel polished and story-led, the rest of the plan can be expanded safely when the other Pixel Crawler packs are added.**

