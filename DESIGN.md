# Design

Everyday problems: each project opens with the problem it solves, and its demo is the answer. Big type and flat colour, one message per section.

- **Signs.** Each section has one main colour, edge to edge, with an inset border. The site itself is black and white; colour belongs to projects, one each.
- **Backgrounds.** Each section sits on something from its own story, never the same one twice: two suns over dunes for JediFy, a checked napkin for Cafe Finder, marbled endpaper for Raconteur Reader, a crossword for Game Solvers, a walking map for Experience, snow for About me, mountains at night for contact. The opening stays plain. Keep them quiet behind text, in the section's own colour, and small to download. They are in `public/textures/`.
- **Photo.** A cutout that stands on something: the first sign's border, or the first project panel on narrower screens. No boxed portraits. About me shows several cutouts on real snow, with soft shadows and no overlaps.
- **Yellow** (`#ffd21f`) is for feedback only: focus and pressed buttons.
- **Type.** Barlow Condensed 700 for sign text, Barlow for reading. Condensed headings, regular text.
- **Cafe Finder's demo** is two things on the napkin: a handwritten note on scrunched paper, and a map cut out along the coast. No filters or list. The real app is dark and has both. Patrick Hand is only for handwriting.
- **Raconteur Reader's demo** is a page of a public-domain book on cream paper, in the device's own serif. Each speaker has one colour, and the recordings in `public/reader/` load only when asked for.
- **Icons.** Phosphor, fill weight only. On the experience timeline, round nodes are work and diamonds are study.
- **Demos** show the project's real idea using its real logic, drawn as part of the sign.
- **Motion.** Things move only when the visitor acts.
- **Turns.** Scrolling from one sign to the next plays a short scene made from the two signs' own backgrounds: a map unfolds, its contours settle into dunes, a book rises and its cover opens on marbled paper, a tablecloth is thrown over it, a crossword fills in, snow drifts up, night falls. Never the same one twice, no added waiting, and plain scrolling with reduced motion. They are in `src/lib/turns/`.
- **Text arrives** in reading order once the new sign has taken over: each piece fades up over the same time however fast the visitor scrolls, and fades out again on the way back.
- **Smooth motion.** Move and fade whole layers; draw on a canvas only what changes in that frame. Never pass an animated CSS variable down a whole section. Heavy loading goes through `src/lib/calm.js`, which waits for a pause in scrolling. A phone's address bar must not rebuild anything. Measure every new turn at 1920 px on a computer as well as on a phone: big layers, two-sided 3D and elements that Chrome repaints as they slant all cost far more there.
- **About me's cutouts** arrive in about three seconds each time the visitor scrolls back to them, and one by one when pressed; they reset only once the sign is fully out of sight: one walks in leaving footprints, one glides in and the skis and poles stick in after, one drops into the snow. Each cutout moves whole; never bend or change the person. Then "tap me" is dug into the snow by a finger: `public/about/tap.webp` holds only light and shade, so the snow shows through. Boot prints, pits and ski tracks come from `public/about/marks.webp`, made the same way. Marks in the snow are grooves with a shaded wall and a pushed-up edge, never flat strokes or a font.
- **Copy.** A project's headline is a problem someone would say out loud, as a question. The line under it answers. On the home page that is one line with the method in it, then the stack, so a recruiter can skim it on a phone. Say each thing once. Project pages include what failed and what is unproven.
- **Avoid** cards inside signs, gradients and shadows used as decoration, labels above headings, and dark-with-neon.
