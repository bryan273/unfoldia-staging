/* What If? V2 curated Dreamlife episodes. */

(function () {

  "use strict";

  const GENRES = {
    "school": {
      "key": "school",
      "accent": "#F28E75",
      "glow": "#FFE1D6",
      "palette": ["#FFD6DE","#F7C96B","#8FD0E8","#F5E8CE","#3E6FA8","#F28E75"],
      "stage": {"sky":["#BFE3FA","#FFE7EE","#FFF6E8"],"ground":"#E9D9C4","fog":"#FFE9EF","props":"school","particles":"petals","sun":"#FFF1D6","rim":"#FFC9D6"},
      "visual": {
        "palette": "Sakura pink, morning butter-yellow, clear sky blue, chalk ivory, navy uniform accents.",
        "environment": "Sunlit school rooftop, cherry trees along the gate, wide windows with floating dust motes.",
        "characters": "Bright contemporary anime proportions, crisp uniforms, expressive eyes, soft cel shading.",
        "lighting": "Low morning sun from the left, long gentle shadows, pastel bounce light.",
        "materials": "Matte painted wood, chalky concrete, satin ribbons, glossy window glass.",
        "camera": "Eye-level medium shots, slow push-ins on decisions, rooftop wide shot for chapter breaks.",
        "effects": "Drifting sakura petals, light dust in sunbeams, breeze moving hair and skirts."
      }
    },
    "romance": {
      "key": "romance",
      "accent": "#A94F70",
      "glow": "#FFD9C9",
      "palette": ["#F8B7A6","#E9A9B8","#F4C784","#A94F70","#FFF0E6","#6E4A7E"],
      "stage": {"sky":["#F6B4A0","#F9CDBE","#FCE6D4"],"ground":"#D9A99C","fog":"#F7C8B8","props":"romance","particles":"bokeh","sun":"#FFD6A8","rim":"#FFB89A"},
      "visual": {
        "palette": "Rose peach twilight, champagne gold, berry bloom accents, soft lavender shadow.",
        "environment": "Riverside rooftop garden at dusk, string lights, a small flower shop below.",
        "characters": "Elegant anime proportions, layered hair with rim light, warm skin glow, soft blush.",
        "lighting": "Golden-hour key light behind characters, warm rim light, bokeh from string lights.",
        "materials": "Silk, linen, polished brass railings, dewy petals, warm glass lanterns.",
        "camera": "Shallow depth of field, over-the-shoulder pairs, close-ups on hands and eyes.",
        "effects": "Floating bokeh, falling rose petals, gentle lens bloom at emotional beats."
      }
    },
    "historical": {
      "key": "historical",
      "accent": "#2E7D6B",
      "glow": "#F4E3B8",
      "palette": ["#2E7D6B","#C79A3B","#F2E3C2","#B84A3E","#83B8A5","#3D3352"],
      "stage": {"sky":["#F5D9A8","#F8E8C8","#E9F1E4"],"ground":"#B9A27C","fog":"#F3E4C6","props":"pavilion","particles":"lanterns","sun":"#FFE2A6","rim":"#F7D58A"},
      "visual": {
        "palette": "Imperial jade, burnished gold, silk ivory, cinnabar lacquer, mist green.",
        "environment": "Celestial pavilion terraces above a misty valley, curved roofs, jade bridges.",
        "characters": "Graceful anime proportions in layered silk robes, ornate hairpins, poised gestures.",
        "lighting": "Warm late-afternoon sun through mist, lantern glow at dusk, soft volumetric rays.",
        "materials": "Lacquered wood, carved jade, gold filigree, silk brocade, ink-wash paper.",
        "camera": "Symmetrical wide establishing shots, slow lateral tracking along corridors.",
        "effects": "Rising sky lanterns, drifting mist, falling plum blossoms, ink-stroke transitions."
      }
    },
    "fantasy": {
      "key": "fantasy",
      "accent": "#6F5BC2",
      "glow": "#D8F3EA",
      "palette": ["#4C6FD8","#7C5AC2","#35B39A","#F7C96B","#E86B8A","#F4EFFF"],
      "stage": {"sky":["#9FB8F5","#C9B8F2","#F3E8FF"],"ground":"#7FA895","fog":"#D8D0F5","props":"ruins","particles":"sparks","sun":"#FFE9B0","rim":"#A6F0DD"},
      "visual": {
        "palette": "Sapphire, amethyst, emerald glow, star gold, rose quartz on pearl skies.",
        "environment": "Surreal floating ruins, broken arches orbiting a glowing ring, waterfalls into clouds.",
        "characters": "Heroic anime proportions, flowing cloaks, glowing runes, gemstone accessories.",
        "lighting": "Magical ring light from below, jewel-tone rim lights, bright sky fill.",
        "materials": "Weathered marble, crystal, enchanted bronze, velvet cloaks, luminous water.",
        "camera": "Sweeping crane shots, low heroic angles, orbit around the ring at reveals.",
        "effects": "Floating motes, rune sparks, slow rotating ring, light rays through ruins."
      }
    },
    "scifi": {
      "key": "scifi",
      "accent": "#2FA6B8",
      "glow": "#DDF8FB",
      "palette": ["#77D5DE","#A99BE8","#6F91DB","#F4EFFF","#F4D59D","#2E3E66"],
      "stage": {"sky":["#A9C6F2","#CFE6F7","#F1F5FF"],"ground":"#9DB3D6","fog":"#D9E8FA","props":"harbor","particles":"data","sun":"#F4F8FF","rim":"#8FF0FF"},
      "visual": {
        "palette": "Electric cyan, lilac, sky blue, pearl white, a single warm pearl-gold accent.",
        "environment": "Bright vertical sky harbor, airships docking at glass towers, holographic signage.",
        "characters": "Sleek anime proportions, tailored tech jackets, glowing seam lines, visor accents.",
        "lighting": "Bright diffuse daylight, cyan practicals, lilac holographic bounce.",
        "materials": "Holographic glass, brushed chrome, soft-touch polymer, light-emitting fabric.",
        "camera": "Vertical tilts up the towers, clean centered framing, quick match cuts on choices.",
        "effects": "Rising data particles, hologram flicker, light trails from passing ships."
      }
    },
    "lifestyle": {
      "key": "lifestyle",
      "accent": "#C47A3A",
      "glow": "#FFE7C4",
      "palette": ["#F7C96B","#F28E75","#F5E8CE","#83B8A5","#789ACB","#8A5A44"],
      "stage": {"sky":["#F7B98A","#FBD7A8","#FFF1DC"],"ground":"#E8D2B4","fog":"#FCE2C2","props":"villa","particles":"sunmotes","sun":"#FFD39A","rim":"#FFC27A"},
      "visual": {
        "palette": "Sunset apricot, dreamlight yellow, linen cream, sea jade, evening sky blue.",
        "environment": "Coastal glass villa on a cliff, infinity pool, warm interiors with long curtains.",
        "characters": "Elegant relaxed anime proportions, linen and soft knits, natural poses.",
        "lighting": "Warm sunset key, glowing interior practicals, sea reflections on ceilings.",
        "materials": "Travertine, oak, frosted glass, linen, brushed brass, calm water.",
        "camera": "Slow dolly through rooms, wide horizon frames, gentle handheld close moments.",
        "effects": "Sun motes, curtain sway, pool caustics, distant sea shimmer."
      }
    }
  };

  const STORIES = [
    {
      "id": "sakura_rooftop",
      "genre": "school",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"屋顶的约定","tagline":"一个学期，一场祭典，一个难以兑现的约定。","premise":"春祭前两周，你转入花守高中。屋顶社团即将解散，仅剩的两位成员并不信任新人。"},
        "vi": {"title":"Lời hẹn sân thượng","tagline":"Một học kỳ, một lễ hội và một lời hứa khó giữ.","premise":"Bạn chuyển đến trường Hanamori hai tuần trước hội xuân. Câu lạc bộ sân thượng sắp giải tán, còn hai thành viên cuối cùng chưa tin người mới."},
        "id": {"title":"Janji di Atap","tagline":"Satu semester, satu festival, satu janji yang belum tentu bisa kautepati.","premise":"Kamu pindah ke SMA Hanamori dua minggu sebelum festival musim semi. Klub atap terancam bubar dan dua anggota terakhirnya belum percaya pada pendatang baru."},
        "ja": {"title":"屋上の約束","tagline":"一学期と一度の祭り。守れるかわからない約束。","premise":"春祭りの二週間前、花守高校に転校したあなた。屋上部は廃部寸前で、残った二人は新入りを信用していない。"},
        "ko": {"title":"옥상의 약속","tagline":"한 학기, 한 번의 축제, 지킬 수 있을지 모를 약속.","premise":"봄 축제 두 주 전 하나모리 고등학교로 전학 왔다. 옥상 동아리는 해체 직전이고 남은 두 부원은 신입을 믿지 않는다."},
        "es": {"title":"La promesa de la azotea","tagline":"Un semestre, un festival y una promesa difícil de cumplir.","premise":"Llegas al instituto Hanamori dos semanas antes del festival de primavera. El club de la azotea va a cerrar y sus dos últimos miembros desconfían de ti."},
        "fr": {"title":"La promesse du toit","tagline":"Un semestre, une fête et une promesse difficile à tenir.","premise":"Tu arrives au lycée Hanamori deux semaines avant la fête du printemps. Le club du toit va fermer et ses deux derniers membres se méfient de toi."},
        "de": {"title":"Das Versprechen auf dem Dach","tagline":"Ein Halbjahr, ein Fest und ein Versprechen, das du vielleicht nicht halten kannst.","premise":"Zwei Wochen vor dem Frühlingsfest wechselst du an die Hanamori-Schule. Dem Dachclub droht das Aus, und seine letzten beiden Mitglieder misstrauen Neulingen."}
      },
      "title": "The Rooftop Promise",
      "tagline": "One semester. One festival. One promise you are not sure you can keep.",
      "premise": "You transfer to Hanamori High two weeks before the spring festival. The rooftop club is about to be shut down, and its last two members do not trust newcomers.",
      "cast": [
        {
          "id": "aoi",
          "name": "Aoi",
          "role": "Club President",
          "archetype": "guarded",
          "portraitId": "npc_school",
          "look": {"skin":"porcelain","hairStyle":"bob","hairColor":"chestnut","eyeColor":"amber","outfit":"school","accessory":"flower"},
          "agenda": "Keep the rooftop club alive without asking anyone for help.",
          "secret": "She already received the closure notice and hid it.",
          "flaw": "Pushes people away before they can leave.",
          "rel": {"trust":8,"affection":4,"tension":18,"respect":10}
        },
        {
          "id": "ren",
          "name": "Ren",
          "role": "Rival Transfer",
          "archetype": "rival",
          "portraitId": "npc_rival",
          "look": {"skin":"porcelain","hairStyle":"spiky","hairColor":"silver","eyeColor":"violet","outfit":"school","accessory":"none"},
          "agenda": "Win the festival stage slot for the band club.",
          "secret": "He was in the rooftop club last year and quit after a fight.",
          "flaw": "Competes instead of apologizing.",
          "rel": {"trust":4,"affection":2,"tension":26,"respect":14}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "First Morning",
          "setting": "School gate, sakura in full bloom",
          "beats": [
            {"who":"narrator","text":"Petals stick to your new uniform before you even reach the gate. Hanamori High looks exactly like the brochure, which makes you suspicious."},
            {"who":"aoi","expr":"guarded","text":"You are standing on the club flyer. The one that says 'Rooftop Club: Still Open'."},
            {"who":"you","expr":"surprised","text":"Sorry. Is it still open?"},
            {"who":"aoi","expr":"melancholy","text":"For eleven more days."},
            {"who":"narrator","expr":"neutral","text":"A petal sticks to the wet ink under your heel."},
            {"who":"you","expr":"guarded","text":"Eleven days is long enough to make another flyer."},
            {"who":"aoi","expr":"surprised","text":"Paper isn't what we're running out of, {name}."},
            {"who":"ren","expr":"melancholy","text":"People, then. I can count those."}
          ],
          "choices": [
            {"text":"Offer to join the club on the spot","to":"s2","fx":{"aoi":{"trust":6,"tension":-4}},"memory":"You offered to join the club on day one.","cost":0},
            {"text":"Ask why it closes in eleven days","to":"s2","fx":{"aoi":{"respect":6,"tension":4}},"clue":"Closure date: festival eve","cost":0},
            {"text":"Hand back the flyer and keep walking","to":"s2","fx":{"aoi":{"trust":-2,"respect":2}},"cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "The Rooftop",
          "setting": "Rooftop garden, laundry-blue sky",
          "beats": [
            {"who":"narrator","text":"The rooftop is half garden, half telescope workshop. Someone has been repairing a brass telescope with tape and stubbornness."},
            {"who":"ren","expr":"determined","text":"So you are the new recruit. Bad timing. The festival committee gives this roof to the band club if the club cannot fill the stage."},
            {"who":"aoi","expr":"guarded","text":"Ren used to say 'we' when he talked about this place."},
            {"who":"narrator","expr":"neutral","text":"A bass note comes up through the drainpipe."},
            {"who":"you","expr":"guarded","text":"There's room for a telescope and an amplifier."},
            {"who":"aoi","expr":"surprised","text":"Try looking at Saturn when the floor shakes."},
            {"who":"ren","expr":"melancholy","text":"Try getting anyone up six flights for a quiet dot."}
          ],
          "choices": [
            {"text":"Propose a stargazing show for the festival","to":"s5","fx":{"aoi":{"respect":8,"affection":3},"ren":{"tension":4}},"flag":"stargaze","cost":0},
            {"text":"Suggest sharing the stage with the band club","to":"s6","fx":{"ren":{"trust":8,"respect":4},"aoi":{"tension":6}},"flag":"share_stage","cost":0},
            {"text":"Private moment: ask Aoi what the telescope means to her","to":"p1","cost":3,"premium":true,"fx":{"aoi":{"affection":8,"trust":8}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: Taped Brass",
          "setting": "Rooftop corner, late afternoon",
          "premiumScene": true,
          "beats": [
            {"who":"aoi","expr":"melancholy","text":"My sister built it. She graduated, left, and stopped calling. Keeping it working felt like keeping a door open."},
            {"who":"aoi","expr":"blush","text":"That is more than I have told anyone this year. Do not make it weird."},
            {"who":"narrator","expr":"neutral","text":"The brass smells faintly of furniture polish."},
            {"who":"you","expr":"guarded","text":"Who made that notch by the eyepiece?"},
            {"who":"aoi","expr":"surprised","text":"My sister. She had to find focus by touch."},
            {"who":"you","expr":"melancholy","text":"Did she ever teach you?"},
            {"who":"aoi","expr":"determined","text":"No. I was furious she could do it in the dark."},
            {"who":"narrator","expr":"smile","text":"Aoi closes her eyes and turns the collar exactly one notch."},
            {"who":"you","expr":"blush","text":"May I look?"},
            {"who":"aoi","expr":"joy","text":"Only if you tell me what I missed."}
          ],
          "choices": [
            {
              "text": "Carry the red glass",
              "to": "s5",
              "cost": 0,
              "fx": {"aoi":{"trust":12,"affection":8}},
              "flag": "secret_key_sakura_rooftop",
              "clue": "The brass notch holds her sister's focus.",
              "memory": "Aoi let you see the sky through her sister's setting."
            },
            {
              "text": "Take the drum downstairs",
              "to": "s6",
              "cost": 0,
              "fx": {"aoi":{"trust":12,"affection":8}},
              "flag": "secret_key_sakura_rooftop",
              "clue": "The brass notch holds her sister's focus.",
              "memory": "Aoi let you see the sky through her sister's setting."
            }
          ],
          "revealsSecret": "aoi"
        },
        "s3": {
          "chapter": 3,
          "title": "Preparation Week",
          "setting": "Classroom after hours",
          "beats": [
            {"who":"narrator","text":"Seven days. Posters, rehearsals, and one telescope lens that refuses to focus."},
            {"who":"ren","expr":"guarded","text":"The committee chair asked me which club deserves the roof. I have not answered yet."},
            {"who":"narrator","expr":"neutral","text":"The chalk leaves white crescents on your cuffs."},
            {"who":"you","expr":"guarded","text":"Who actually uses the roof when nobody's watching?"},
            {"who":"aoi","expr":"surprised","text":"Count the thermos rings on the sill."},
            {"who":"ren","expr":"melancholy","text":"One is mine. I used to take tea without asking."}
          ],
          "choices": [
            {"text":"Ask Ren to tell the truth about why he quit","to":"s7","fx":{"ren":{"respect":6,"tension":6}},"clue":"Ren quit after an argument with Aoi","cost":0},
            {"text":"Stay late with Aoi and fix the lens","to":"s7","fx":{"aoi":{"affection":8,"trust":6}},"flag":"lens_fixed","cost":0},
            {"text":"Recruit classmates to fill the show","to":"s7","fx":{"aoi":{"respect":6},"ren":{"respect":6}},"flag":"recruits","cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: Festival Eve",
          "setting": "Rooftop at dusk",
          "blindbox": true,
          "twists": [
            {
              "id": "storm",
              "label": "A spring storm rolls in",
              "beats": [
                {"who":"narrator","text":"Thunder. The festival committee moves every outdoor act indoors, except one slot on the rooftop if someone dares."},
                {"who":"you","expr":"neutral","text":"Move the chairs away from the wet edge."},
                {"who":"narrator","expr":"guarded","text":"Rain beads on the telescope cap like mercury."},
                {"who":"aoi","expr":"surprised","text":"Even rain looks strange through this glass."}
              ],
              "fx": {"ren":{"tension":-6},"aoi":{"tension":4}}
            },
            {
              "id": "letter",
              "label": "A letter from Aoi's sister",
              "beats": [
                {"who":"aoi","expr":"surprised","text":"She wrote back. She is coming to the festival. She wants to see if the telescope still works."},
                {"who":"you","expr":"neutral","text":"Should we set another place?"},
                {"who":"narrator","expr":"guarded","text":"Aoi rubs a thumb across the empty eyecup."},
                {"who":"aoi","expr":"surprised","text":"She always wore her glasses to look through this."}
              ],
              "fx": {"aoi":{"affection":6,"trust":4}}
            },
            {
              "id": "notice",
              "label": "The hidden notice surfaces",
              "beats": [
                {"who":"ren","expr":"surprised","text":"You knew the roof was already given away. You let us all keep working anyway?"},
                {"who":"you","expr":"neutral","text":"Let me read the date aloud."},
                {"who":"narrator","expr":"guarded","text":"The staple holes have gone rusty."},
                {"who":"aoi","expr":"surprised","text":"I kept hoping the date would change if I didn't unfold it."}
              ],
              "fx": {"aoi":{"tension":10},"ren":{"tension":6}},
              "clue": "The closure notice was signed two weeks ago"
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "The Last Slot",
          "setting": "Rooftop, lanterns lit",
          "beats": [
            {"who":"narrator","text":"The festival crowd waits. Two clubs, one roof, and a sky that might clear in time."},
            {"who":"aoi","expr":"determined","text":"Whatever happens next, I want it to be your call too, {name}."},
            {"who":"narrator","expr":"neutral","text":"Someone has taped a red filter over the stairwell lamp."},
            {"who":"you","expr":"guarded","text":"My eyes have finally adjusted."},
            {"who":"aoi","expr":"surprised","text":"Look down. Even the people in the yard are looking up."},
            {"who":"ren","expr":"melancholy","text":"I forgot a crowd could be this quiet."},
            {"who":"you","expr":"determined","text":"Then let's give them something worth waiting for."}
          ],
          "choices": [
            {"text":"Merge the band and astronomy shows","to":"end","cost":0,"fx":{"aoi":{"trust":3}},"flag":"resolve_together"},
            {"text":"Ask Aoi for a second night under the stars","to":"end","cost":0,"fx":{"ren":{"respect":3}},"flag":"resolve_two_of_us"},
            {"text":"Hand the telescope to next spring's club","to":"end","cost":0,"fx":{"ren":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "Red Glass",
          "setting": "Red Glass",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A box of cracked bike reflectors rattles under the sink."},
            {"who":"aoi","expr":"guarded","text":"White light ruins night vision for twenty minutes."},
            {"who":"you","expr":"surprised","text":"So each visitor borrows a little red moon?"},
            {"who":"ren","expr":"melancholy","text":"I can fit one over the music stand."},
            {"who":"aoi","expr":"determined","text":"Leave a corner clear for the steps."},
            {"who":"you","expr":"smile","text":"I'll test the stairs with my eyes half shut."}
          ],
          "choices": [{"text":"Cut filters for visitors","to":"s3","cost":0,"fx":{"aoi":{"trust":3}}},{"text":"Mark the stair edges","to":"s3","cost":0,"fx":{"ren":{"respect":3}}}]
        },
        "s6": {
          "chapter": 2,
          "title": "Sound Check",
          "setting": "Sound Check",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The bass drum rolls a pencil off the parapet."},
            {"who":"aoi","expr":"guarded","text":"There goes Jupiter again."},
            {"who":"you","expr":"surprised","text":"Play that note once more."},
            {"who":"ren","expr":"melancholy","text":"I'll put my jacket beneath the foot pedal."},
            {"who":"aoi","expr":"determined","text":"Look now. Four moons, all perfectly still."},
            {"who":"you","expr":"smile","text":"Nobody moves until I've drawn them."}
          ],
          "choices": [
            {"text":"Sketch Jupiter for the flyer","to":"s3","cost":0,"fx":{"aoi":{"trust":3}}},
            {"text":"Mark the quiet beat","to":"s3","cost":0,"fx":{"ren":{"respect":3}}}
          ]
        },
        "s7": {
          "chapter": 3,
          "title": "The Queue",
          "setting": "The Queue",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Six flights below, a first-year turns back at the stairs."},
            {"who":"aoi","expr":"guarded","text":"She came for the telescope."},
            {"who":"you","expr":"surprised","text":"Could we bring the sky down to her?"},
            {"who":"ren","expr":"melancholy","text":"The practice room has an old projection screen."},
            {"who":"aoi","expr":"determined","text":"One lens upstairs, one picture below."},
            {"who":"you","expr":"smile","text":"Let's borrow it before rehearsal ends."}
          ],
          "choices": [{"text":"Borrow the screen","to":"s8","cost":0,"fx":{"aoi":{"trust":3}}},{"text":"Recruit a projectionist","to":"s8","cost":0,"fx":{"ren":{"respect":3}}}]
        },
        "s8": {
          "chapter": 3,
          "title": "Upside Down",
          "setting": "Upside Down",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"On the screen the school clock hangs upside down."},
            {"who":"aoi","expr":"guarded","text":"That's what a lens does to your life."},
            {"who":"you","expr":"surprised","text":"Then the arrow to the roof points into the cellar."},
            {"who":"ren","expr":"melancholy","text":"Leave it! Kids are following it and laughing."},
            {"who":"aoi","expr":"determined","text":"They'll miss the show."},
            {"who":"you","expr":"smile","text":"I'll draw a second arrow with a little explanation."}
          ],
          "choices": [{"text":"Draw the light path","to":"bb","cost":0,"fx":{"aoi":{"trust":3}}},{"text":"Guide the first group","to":"bb","cost":0,"fx":{"ren":{"respect":3}}}]
        },
        "s9": {
          "chapter": 4,
          "title": "Roll Call",
          "setting": "Roll Call",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The roof door clicks shut behind the last arrival."},
            {"who":"aoi","expr":"guarded","text":"Somebody's missing from the list."},
            {"who":"you","expr":"surprised","text":"You left your own name off."},
            {"who":"ren","expr":"melancholy","text":"She always counts the telescope as a person."},
            {"who":"aoi","expr":"determined","text":"It shows up every time."},
            {"who":"you","expr":"smile","text":"Tonight both of you get a chair."}
          ],
          "choices": [
            {"text":"Set out the folding chairs","to":"s10","cost":0,"fx":{"aoi":{"trust":3}}},
            {"text":"Save a place by the lens","to":"s10","cost":0,"fx":{"ren":{"respect":3}}}
          ]
        },
        "s10": {
          "chapter": 5,
          "title": "The Missing Bar",
          "setting": "The Missing Bar",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Music leaks through the ceiling in uneven threes."},
            {"who":"aoi","expr":"guarded","text":"I thought the band played in four."},
            {"who":"you","expr":"surprised","text":"Why does that gap sound so familiar?"},
            {"who":"ren","expr":"melancholy","text":"That's where somebody used to turn a page."},
            {"who":"aoi","expr":"determined","text":"There's still a pencil line on the stand."},
            {"who":"you","expr":"smile","text":"We've got one rehearsal left to fill it."}
          ],
          "choices": [
            {"text":"Try a silent measure","to":"s11","cost":0,"fx":{"aoi":{"trust":3}}},
            {"text":"Invite the crowd to hum","to":"s11","cost":0,"fx":{"ren":{"respect":3}}},
            {"text":"Rest in the Score","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "Paper Sky",
          "setting": "Paper Sky",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Clouds erase the first three stars on your chart."},
            {"who":"aoi","expr":"guarded","text":"I kept every bad drawing from last term."},
            {"who":"you","expr":"surprised","text":"Can we hang them across the screen?"},
            {"who":"ren","expr":"melancholy","text":"This lopsided one is mine. Don't rotate it."},
            {"who":"aoi","expr":"determined","text":"You actually drew Saturn with both ears."},
            {"who":"you","expr":"smile","text":"Somebody downstairs just recognized it."}
          ],
          "choices": [
            {"text":"Sign the old sketches","to":"s12","cost":0,"fx":{"aoi":{"trust":3}}},
            {"text":"Hang a blank sheet for visitors","to":"s12","cost":0,"fx":{"ren":{"respect":3}}}
          ]
        },
        "s12": {
          "chapter": 6,
          "title": "Eleven Days",
          "setting": "Eleven Days",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The original flyer flaps against the rooftop door."},
            {"who":"aoi","expr":"guarded","text":"Your shoe print is still on it, {name}."},
            {"who":"you","expr":"surprised","text":"My first contribution to astronomy."},
            {"who":"ren","expr":"melancholy","text":"Makes a decent outline of a comet."},
            {"who":"aoi","expr":"determined","text":"Tomorrow this won't be the same club."},
            {"who":"you","expr":"smile","text":"I'd like us to choose what goes on the next flyer."}
          ],
          "choices": [{"text":"Pass the marker","to":"s4","cost":0,"fx":{"aoi":{"trust":3}}},{"text":"Gather the clubs","to":"s4","cost":0,"fx":{"ren":{"respect":3}}}]
        },
        "p2": {
          "chapter": 5,
          "title": "Rest in the Score",
          "setting": "Rest in the Score",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Ren lifts the lid of the piano bench. A mitten lies on the music."},
            {"who":"ren","expr":"guarded","text":"I kept her page-turning mitten. Stupid thing to keep."},
            {"who":"you","expr":"surprised","text":"Aoi's sister played with you?"},
            {"who":"ren","expr":"melancholy","text":"I walked out when she missed rehearsal for a hospital visit."},
            {"who":"narrator","expr":"determined","text":"His pencil stops at a bar containing only rests."},
            {"who":"you","expr":"smile","text":"Did you ever ask how she was?"},
            {"who":"ren","expr":"blush","text":"I wrote four bars instead. Never played them."},
            {"who":"you","expr":"joy","text":"Can you play them here?"},
            {"who":"ren","expr":"neutral","text":"Only the left hand. The right is hers if she wants it."},
            {"who":"you","expr":"determined","text":"I'll turn the page when you nod."}
          ],
          "unlocksCg": "cg_sakura_rooftop",
          "revealsSecret": "ren",
          "choices": [
            {
              "text": "Keep the mitten safe",
              "to": "s11",
              "cost": 0,
              "fx": {"ren":{"trust":12,"affection":8}},
              "flag": "secret_key_sakura_rooftop",
              "clue": "The pencilled rests belonged to a missing pianist.",
              "memory": "Ren played the apology with one hand."
            },
            {
              "text": "Mark the rests for rehearsal",
              "to": "s11",
              "cost": 0,
              "fx": {"ren":{"trust":12,"affection":8}},
              "flag": "secret_key_sakura_rooftop",
              "clue": "The pencilled rests belonged to a missing pianist.",
              "memory": "Ren played the apology with one hand."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "The Quiet Measure",
          "text": "On opening night the band leaves four bars empty. Aoi turns the telescope toward the practice room. From an open window comes the right-hand part, tentative and exactly on time.",
          "tone": "secret",
          "cgId": "cg_sakura_rooftop",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_sakura_rooftop"}
        },
        {
          "id": "together",
          "title": "Stars Over Hanamori",
          "tone": "warm",
          "when": {"flag":"resolve_together"},
          "text": "Band music under a clearing sky, telescopes lined along the railing. Ren and Aoi share the mic for one awkward, perfect thank-you. The club stays open, with more members than chairs."
        },
        {
          "id": "two_of_us",
          "title": "The Rooftop Promise",
          "tone": "romantic",
          "when": {"flag":"resolve_two_of_us"},
          "text": "Only twelve people come to the stargazing show. Aoi does not count them. She counts the seconds you spend looking through the lens she fixed with you."
        },
        {
          "id": "next_spring",
          "title": "Next Spring",
          "tone": "bittersweet",
          "text": "The roof goes to the band club. Aoi hands you the telescope key anyway. 'Next spring,' she says, and for once it sounds like a plan instead of a goodbye."
        }
      ],
      "coverId": "cover_sakura_rooftop",
      "cgId": "cg_sakura_rooftop"
    },
    {
      "id": "twilight_florist",
      "genre": "romance",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"花店暮色","tagline":"每束花都有花语。今晚有一束属于你。","premise":"你继承了陌生姨妈的河畔花店。一位常客每周五黄昏订同一束花，却从不说送给谁。"},
        "vi": {"title":"Hoàng hôn ở tiệm hoa","tagline":"Mỗi bó hoa mang một lời nhắn. Tối nay có một bó dành cho bạn.","premise":"Bạn thừa kế tiệm hoa ven sông của người dì ít gặp. Chiều thứ Sáu nào một vị khách cũng đặt cùng một bó hoa và giấu tên người nhận."},
        "id": {"title":"Senja di Toko Bunga","tagline":"Setiap buket membawa pesan. Malam ini ada satu untukmu.","premise":"Kamu mewarisi toko bunga tepi sungai dari bibi yang jarang kautemui. Setiap Jumat senja seorang pelanggan memesan buket yang sama dan merahasiakan penerimanya."},
        "ja": {"title":"花屋の黄昏","tagline":"花束には言葉が宿る。今夜のひと束はあなたへ。","premise":"疎遠だった叔母から川辺の花屋を継いだあなた。毎週金曜の夕暮れに同じ花束を頼む常連は、贈る相手を明かさない。"},
        "ko": {"title":"꽃집의 황혼","tagline":"꽃다발마다 사연이 있다. 오늘 밤 하나는 당신 몫이다.","premise":"왕래가 뜸했던 이모에게 강변 꽃집을 물려받았다. 금요일 해 질 녘마다 같은 꽃다발을 주문하는 손님은 받을 사람이 누군지 말하지 않는다."},
        "es": {"title":"Atardecer en la floristería","tagline":"Cada ramo lleva un mensaje. Esta noche hay uno para ti.","premise":"Heredas una floristería junto al río de una tía a la que apenas conocías. Cada viernes al anochecer alguien pide el mismo ramo y nunca dice para quién."},
        "fr": {"title":"Crépuscule chez le fleuriste","tagline":"Chaque bouquet porte un message. Ce soir, il y en a un pour toi.","premise":"Une tante que tu connaissais à peine te lègue sa boutique au bord de la rivière. Chaque vendredi soir, un habitué commande le même bouquet sans dire pour qui."},
        "de": {"title":"Abendrot im Blumenladen","tagline":"Jeder Strauß trägt eine Botschaft. Heute Abend gilt eine dir.","premise":"Von einer kaum bekannten Tante erbst du einen Blumenladen am Fluss. Jeden Freitagabend bestellt ein Stammkunde denselben Strauß und verrät nie, für wen."}
      },
      "title": "Twilight at the Florist",
      "tagline": "Every bouquet carries a message. Tonight one of them is for you.",
      "premise": "You inherit a small riverside flower shop from an aunt you barely knew. A regular customer orders the same bouquet every Friday at dusk, and never says who it is for.",
      "cast": [
        {
          "id": "elio",
          "name": "Elio",
          "role": "Friday Customer",
          "archetype": "mysterious",
          "portraitId": "npc_romance",
          "look": {"skin":"porcelain","hairStyle":"short","hairColor":"silver","eyeColor":"hazel","outfit":"romance","accessory":"none"},
          "agenda": "Finish a promise he made to your aunt.",
          "secret": "He is the composer whose song your aunt loved; the bouquets go to her grave.",
          "flaw": "Hides grief behind charm.",
          "rel": {"trust":6,"affection":8,"tension":10,"respect":8}
        },
        {
          "id": "mira",
          "name": "Mira",
          "role": "Best Friend",
          "archetype": "loyal",
          "portraitId": "protagonist_f",
          "look": {"skin":"peach","hairStyle":"bob","hairColor":"chestnut","eyeColor":"amber","outfit":"lifestyle","accessory":"none"},
          "agenda": "Get you to sell the shop and move back to the city.",
          "secret": "She already found a buyer.",
          "flaw": "Decides for people she loves.",
          "rel": {"trust":30,"affection":18,"tension":8,"respect":20}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "Inheritance",
          "setting": "Flower shop, river glowing peach",
          "beats": [
            {"who":"narrator","text":"The shop smells like wet stems and old paper. A ledger on the counter has one entry repeated every Friday: 'E. White peonies. Paid in advance.'"},
            {"who":"elio","expr":"smile","text":"You must be the niece. I am early. I am usually early."},
            {"who":"narrator","expr":"neutral","text":"A white anemone opens against the cloudy bucket glass."},
            {"who":"you","expr":"guarded","text":"My aunt never put prices on Fridays."},
            {"who":"elio","expr":"surprised","text":"She said people already knew what Fridays cost."},
            {"who":"mira","expr":"melancholy","text":"That's one way to keep a dreadful ledger."}
          ],
          "choices": [
            {"text":"Ask who the peonies are for","to":"s2","fx":{"elio":{"tension":6,"respect":4}},"clue":"Elio pays a year in advance","cost":0},
            {"text":"Wrap them carefully without asking","to":"s2","fx":{"elio":{"trust":8}},"memory":"You respected Elio's silence on day one.","cost":0},
            {"text":"Joke that you might raise the price","to":"s2","fx":{"elio":{"affection":6}},"cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "Mira's Offer",
          "setting": "Riverside cafe",
          "beats": [
            {"who":"mira","expr":"determined","text":"A developer wants the whole block. You could pay off your loans and come home by summer."},
            {"who":"you","expr":"guarded","text":"You already talked to them, didn't you?"},
            {"who":"narrator","expr":"neutral","text":"Foam collapses on the coffee neither of you ordered."},
            {"who":"you","expr":"guarded","text":"Does the buyer know about the garden?"},
            {"who":"elio","expr":"surprised","text":"I buy one bunch. I don't own a vote."},
            {"who":"mira","expr":"melancholy","text":"I asked them to hold the offer for thirty days."}
          ],
          "choices": [
            {"text":"Tell Mira you need a month to decide","to":"s5","fx":{"mira":{"respect":6,"tension":4}},"flag":"month","cost":0},
            {"text":"Get angry that she acted without asking","to":"s6","fx":{"mira":{"tension":12,"trust":-4}},"cost":0},
            {"text":"Premium scene: walk the river with Mira like old times","to":"p1","cost":3,"premium":true,"fx":{"mira":{"affection":8,"trust":6}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: The Old Bridge",
          "setting": "Stone bridge at dusk",
          "premiumScene": true,
          "beats": [
            {"who":"mira","expr":"melancholy","text":"When you left for the city I thought I lost you. Now you have a shop and I am scared it happens again."},
            {"who":"mira","expr":"smile","text":"Fine. One month. But I get free tulips."},
            {"who":"narrator","expr":"neutral","text":"The bridge still has a notch where two bikes once locked together."},
            {"who":"you","expr":"guarded","text":"Did you come back here alone?"},
            {"who":"mira","expr":"surprised","text":"Every Friday after you left. I brought both locks."},
            {"who":"you","expr":"melancholy","text":"You could have called."},
            {"who":"mira","expr":"determined","text":"I couldn't bear another conversation with a train announcement behind it."},
            {"who":"narrator","expr":"smile","text":"Mira lays a tiny brass key in your palm."},
            {"who":"you","expr":"blush","text":"Does the second lock still open?"},
            {"who":"mira","expr":"joy","text":"Only one way to find out."}
          ],
          "choices": [
            {
              "text": "Fetch ice before the shops shut",
              "to": "s5",
              "cost": 0,
              "fx": {"mira":{"trust":12,"affection":8}},
              "flag": "secret_key_twilight_florist",
              "clue": "Mira kept both bicycle locks.",
              "memory": "You unlocked the second bicycle chain together."
            },
            {
              "text": "Walk home by the flower stalls",
              "to": "s6",
              "cost": 0,
              "fx": {"mira":{"trust":12,"affection":8}},
              "flag": "secret_key_twilight_florist",
              "clue": "Mira kept both bicycle locks.",
              "memory": "You unlocked the second bicycle chain together."
            }
          ],
          "revealsSecret": "mira"
        },
        "s3": {
          "chapter": 3,
          "title": "Friday Again",
          "setting": "Rooftop garden above the shop",
          "beats": [
            {"who":"elio","expr":"melancholy","text":"Your aunt used to hum a song while she wrapped these. I wrote it. Badly, at nineteen."},
            {"who":"elio","expr":"blush","text":"I have not played it since she passed. I am not sure why I am telling you."},
            {"who":"narrator","expr":"neutral","text":"A wren tugs twine out of the pea supports."},
            {"who":"you","expr":"guarded","text":"Even the birds buy on credit here."},
            {"who":"elio","expr":"surprised","text":"She let me run a tab for seventeen years."},
            {"who":"mira","expr":"melancholy","text":"And left me the maths. Get the blue folder."}
          ],
          "choices": [
            {"text":"Ask him to play it for the shop's reopening","to":"s7","fx":{"elio":{"trust":8,"affection":6}},"flag":"song","cost":0},
            {"text":"Share a memory of your aunt","to":"s7","fx":{"elio":{"trust":10}},"clue":"Your aunt kept his sheet music","cost":0},
            {"text":"Keep it light and change the subject","to":"s7","fx":{"elio":{"affection":2,"tension":4}},"cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: The Sealed Drawer",
          "setting": "Back room, lantern light",
          "blindbox": true,
          "twists": [
            {
              "id": "sheet",
              "label": "Sheet music in the drawer",
              "beats": [
                {"who":"narrator","text":"Under the receipts: handwritten sheet music, signed 'For the shop. Play it when someone stays.'"},
                {"who":"you","expr":"neutral","text":"Can you play what's legible?"},
                {"who":"narrator","expr":"guarded","text":"A pencil taps a rhythm on the till."},
                {"who":"elio","expr":"surprised","text":"That's her terrible fingering. I'd know it anywhere."}
              ],
              "fx": {"elio":{"affection":8}},
              "clue": "Signed sheet music"
            },
            {
              "id": "deed",
              "label": "A second deed",
              "beats": [
                {"who":"narrator","text":"A deed for the rooftop garden in Mira's mother's name. Your aunt and her family were partners."},
                {"who":"you","expr":"neutral","text":"Who paid for the first bed of roses?"},
                {"who":"narrator","expr":"guarded","text":"Two signatures cross under a brown water ring."},
                {"who":"elio","expr":"surprised","text":"They always did share the good scissors."}
              ],
              "fx": {"mira":{"trust":8,"tension":-4}},
              "clue": "Shared rooftop deed"
            },
            {
              "id": "letter",
              "label": "A letter addressed to you",
              "beats": [
                {"who":"narrator","text":"'If you are reading this, you came. Do not keep the shop for me. Keep it only if it keeps you.'"},
                {"who":"you","expr":"neutral","text":"May I keep her envelope too?"},
                {"who":"narrator","expr":"guarded","text":"There is potting soil under the flap."},
                {"who":"elio","expr":"surprised","text":"She must have sealed it out here."}
              ],
              "fx": {"mira":{"respect":4},"elio":{"respect":4}}
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "Reopening Night",
          "setting": "Shop front, string lights over the river",
          "beats": [
            {"who":"narrator","text":"The developer's contract waits on the counter. Elio waits by the door with a guitar case. Mira waits for your answer."},
            {"who":"narrator","expr":"neutral","text":"Wax drips from a lantern into an empty saucer."},
            {"who":"you","expr":"guarded","text":"We should put something under the candles."},
            {"who":"elio","expr":"surprised","text":"Already done. Old music pages."},
            {"who":"mira","expr":"melancholy","text":"Look closer. Those are copies of the bill of sale."},
            {"who":"you","expr":"determined","text":"Good. I want clean paper for what comes next."}
          ],
          "choices": [
            {"text":"Keep the shop and ask Elio to stay","to":"end","cost":0,"fx":{"elio":{"trust":3}},"flag":"resolve_stay"},
            {"text":"Negotiate a garden for the whole block","to":"end","cost":0,"fx":{"mira":{"respect":3}},"flag":"resolve_garden"},
            {"text":"Open alone on Fridays","to":"end","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "Cold Room",
          "setting": "Cold Room",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The cooler coughs twice and goes quiet."},
            {"who":"elio","expr":"guarded","text":"Your aunt used to thump it here."},
            {"who":"you","expr":"surprised","text":"That only makes the buckets jump."},
            {"who":"mira","expr":"melancholy","text":"The ice seller still owes her for his wedding."},
            {"who":"elio","expr":"determined","text":"Peonies last longer with their feet cold."},
            {"who":"you","expr":"smile","text":"I'll collect a debt in crushed ice."}
          ],
          "choices": [
            {"text":"Call the ice seller","to":"s3","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Float the peonies in the sink","to":"s3","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "s6": {
          "chapter": 2,
          "title": "Market Steps",
          "setting": "Market Steps",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Broken stems stripe the stone steps green."},
            {"who":"elio","expr":"guarded","text":"I can tell which stall she visited by the smell."},
            {"who":"you","expr":"surprised","text":"Then lead with your nose."},
            {"who":"mira","expr":"melancholy","text":"Leave room for flowers people can actually afford."},
            {"who":"elio","expr":"determined","text":"Feverfew. Pennies a fistful and lasts a week."},
            {"who":"you","expr":"smile","text":"We'll try a whole window of it."}
          ],
          "choices": [{"text":"Buy feverfew","to":"s3","cost":0,"fx":{"elio":{"trust":3}}},{"text":"Ask for cuttings","to":"s3","cost":0,"fx":{"mira":{"respect":3}}}]
        },
        "s7": {
          "chapter": 3,
          "title": "The Friday Tab",
          "setting": "The Friday Tab",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Every Friday in the blue folder has a pressed leaf."},
            {"who":"elio","expr":"guarded","text":"Look how thin they get each winter."},
            {"who":"you","expr":"surprised","text":"She kept the shop open for one customer?"},
            {"who":"mira","expr":"melancholy","text":"Rent doesn't care who comes in."},
            {"who":"elio","expr":"determined","text":"She never seemed lonely when the door rang."},
            {"who":"you","expr":"smile","text":"Let's ask the neighbors what that bell meant."}
          ],
          "choices": [
            {"text":"Collect the neighbors' stories","to":"s8","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Price a shorter week","to":"s8","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "s8": {
          "chapter": 3,
          "title": "A Bell Below",
          "setting": "A Bell Below",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A seamstress brings in a tiny brass bell."},
            {"who":"elio","expr":"guarded","text":"Your aunt rang this when the lift failed."},
            {"who":"you","expr":"surprised","text":"So people upstairs could order from the landing?"},
            {"who":"mira","expr":"melancholy","text":"I thought she was calling for help all those years."},
            {"who":"elio","expr":"determined","text":"Sometimes she was asking who needed it."},
            {"who":"you","expr":"smile","text":"Let's hang the bell where the street can hear."}
          ],
          "choices": [
            {"text":"Test the bell outside","to":"bb","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Make an upstairs order book","to":"bb","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "s9": {
          "chapter": 4,
          "title": "Wet Ink",
          "setting": "Wet Ink",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A smear of violet ink stains the bottom of the drawer."},
            {"who":"elio","expr":"guarded","text":"We can still read the names at the edges."},
            {"who":"you","expr":"surprised","text":"They all live above this block."},
            {"who":"mira","expr":"melancholy","text":"I sent the buyer a plan with blank floors."},
            {"who":"elio","expr":"determined","text":"They'll see beds and kitchens if we draw them in."},
            {"who":"you","expr":"smile","text":"Pass the violet pencil."}
          ],
          "choices": [
            {"text":"Map the upstairs rooms","to":"s10","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Invite tenants to the viewing","to":"s10","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "s10": {
          "chapter": 5,
          "title": "Last Delivery",
          "setting": "Last Delivery",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Rain catches on a bicycle basket full of lilies."},
            {"who":"elio","expr":"guarded","text":"Friday again. It keeps happening."},
            {"who":"you","expr":"surprised","text":"Would you like company on the last delivery?"},
            {"who":"mira","expr":"melancholy","text":"I can watch the till until dark."},
            {"who":"elio","expr":"determined","text":"Take the ribbon off. It whistles in the wind."},
            {"who":"you","expr":"smile","text":"I'll wind it round the handlebar."}
          ],
          "choices": [
            {"text":"Close the register together","to":"s11","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Deliver the lilies by bicycle","to":"s11","cost":0,"fx":{"mira":{"respect":3}}},
            {"text":"The B Side","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "One More Month",
          "setting": "One More Month",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Children plant feverfew in the cracks between paving stones."},
            {"who":"elio","expr":"guarded","text":"There goes your expensive bouquet."},
            {"who":"you","expr":"surprised","text":"It cost a penny. The pavement looks rich."},
            {"who":"mira","expr":"melancholy","text":"I've got the buyer waiting on the phone."},
            {"who":"elio","expr":"determined","text":"You can tell them what a penny buys."},
            {"who":"you","expr":"smile","text":"Give me a minute to count the blossoms."}
          ],
          "choices": [
            {"text":"Negotiate a garden easement","to":"s12","cost":0,"fx":{"elio":{"trust":3}}},
            {"text":"Draw up the Friday rota","to":"s12","cost":0,"fx":{"mira":{"respect":3}}}
          ]
        },
        "s12": {
          "chapter": 6,
          "title": "The First Customer",
          "setting": "The First Customer",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The street bell gives one blunt note."},
            {"who":"elio","expr":"guarded","text":"Forgot to oil it again."},
            {"who":"you","expr":"surprised","text":"No, that's exactly how I remember it."},
            {"who":"mira","expr":"melancholy","text":"Someone outside wants to know if we're open."},
            {"who":"elio","expr":"determined","text":"I'm still standing here with my penny."},
            {"who":"you","expr":"smile","text":"Then you get to hear the decision first."}
          ],
          "choices": [{"text":"Pull up the shutters","to":"s4","cost":0,"fx":{"elio":{"trust":3}}},{"text":"Light the garden path","to":"s4","cost":0,"fx":{"mira":{"respect":3}}}]
        },
        "p2": {
          "chapter": 5,
          "title": "The B Side",
          "setting": "The B Side",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Elio slips a cassette into the shop's ancient deck."},
            {"who":"elio","expr":"guarded","text":"Side A was her favorite. Nobody's heard B."},
            {"who":"you","expr":"surprised","text":"Is that the bell before the piano starts?"},
            {"who":"elio","expr":"melancholy","text":"She recorded my audition over a delivery list."},
            {"who":"narrator","expr":"determined","text":"A woman's voice interrupts to remind him to breathe."},
            {"who":"you","expr":"smile","text":"You stopped there every time?"},
            {"who":"elio","expr":"blush","text":"For years. I thought that was the last thing she said."},
            {"who":"you","expr":"joy","text":"Let it run past the click."},
            {"who":"elio","expr":"neutral","text":"Listen. She's laughing because the lilies fell over."},
            {"who":"you","expr":"determined","text":"We can leave that part in."}
          ],
          "unlocksCg": "cg_twilight_florist",
          "revealsSecret": "elio",
          "choices": [
            {
              "text": "Copy the tape for the family",
              "to": "s11",
              "cost": 0,
              "fx": {"elio":{"trust":12,"affection":8}},
              "flag": "secret_key_twilight_florist",
              "clue": "The tape runs eleven seconds past the final chord.",
              "memory": "You heard your aunt laugh again beside Elio."
            },
            {
              "text": "Write the date on the sleeve",
              "to": "s11",
              "cost": 0,
              "fx": {"elio":{"trust":12,"affection":8}},
              "flag": "secret_key_twilight_florist",
              "clue": "The tape runs eleven seconds past the final chord.",
              "memory": "You heard your aunt laugh again beside Elio."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "Side B on Fridays",
          "text": "Every Friday at closing the bell rings twice, once from the street and once from the tape. Customers learn to wait through the silence for the laugh.",
          "tone": "secret",
          "cgId": "cg_twilight_florist",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_twilight_florist"}
        },
        {
          "id": "stay",
          "title": "Someone Stays",
          "tone": "romantic",
          "when": {"flag":"resolve_stay"},
          "text": "The song is clumsy and beautiful. Customers stop on the bridge to listen. When it ends, Elio does not buy peonies. He asks what flower you like."
        },
        {
          "id": "garden",
          "title": "A Garden for Everyone",
          "tone": "warm",
          "when": {"flag":"resolve_garden"},
          "text": "The block changes, but the rooftop garden becomes a public park with your aunt's name on a small brass plate. Mira cries first. You cry second."
        },
        {
          "id": "keep_alone",
          "title": "Open on Fridays",
          "tone": "bittersweet",
          "text": "You keep the shop. Elio still comes every Friday, a little less sad each time. Some stories bloom slowly, and that is allowed."
        }
      ],
      "coverId": "cover_twilight_florist",
      "cgId": "cg_twilight_florist"
    },
    {
      "id": "jade_pavilion",
      "genre": "historical",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"玉阁之约","tagline":"千灯照宫廷，一纸盟约系两国。","premise":"你初到浮空玉阁当书记。日落时，只有你读得懂皇帝要签的古老盟约。"},
        "vi": {"title":"Hiệp ước Ngọc Các","tagline":"Ngàn đèn cung điện. Một chữ ký định đoạt hai vương quốc.","premise":"Bạn đến Ngọc Các lơ lửng trên mây làm thư lại. Đến hoàng hôn, chỉ bạn đọc được cổ ước hoàng đế phải ký."},
        "id": {"title":"Perjanjian Paviliun Giok","tagline":"Seribu lentera istana. Satu tanda tangan menentukan nasib dua kerajaan.","premise":"Kamu mulai bekerja sebagai juru tulis di Paviliun Giok yang melayang. Saat senja hanya kamu yang bisa membaca perjanjian kuno yang harus ditandatangani kaisar."},
        "ja": {"title":"翡翠楼の盟約","tagline":"千の灯がともる宮廷。ひとつの署名が二国を左右する。","premise":"空に浮かぶ翡翠楼で働き始めた新人書記。日が沈む頃、皇帝が署名する古い盟約を読めるのはあなただけだ。"},
        "ko": {"title":"비취 누각의 조약","tagline":"등불 천 개가 빛나는 궁정. 서명 하나에 두 왕국이 달렸다.","premise":"공중에 뜬 비취 누각에 신참 서기로 왔다. 해 질 무렵 황제가 서명할 옛 조약을 읽을 수 있는 사람은 당신뿐이다."},
        "es": {"title":"El pacto del Pabellón de Jade","tagline":"Mil faroles en la corte. Tu firma decide el destino de dos reinos.","premise":"Llegas al pabellón flotante como aprendiz de escriba. Al ponerse el sol, solo tú puedes leer el antiguo tratado que debe firmar el emperador."},
        "fr": {"title":"Le pacte du Pavillon de Jade","tagline":"Mille lanternes à la cour. Ta signature décide du sort de deux royaumes.","premise":"Tu débutes comme scribe au pavillon flottant. Au coucher du soleil, toi seul sais lire le traité ancien que doit signer l’empereur."},
        "de": {"title":"Der Pakt im Jadepavillon","tagline":"Tausend Laternen am Hof. Deine Unterschrift entscheidet über zwei Reiche.","premise":"Als Schreibkraft fängst du im schwebenden Jadepavillon an. Bei Sonnenuntergang kannst nur du den alten Vertrag lesen, den der Kaiser unterzeichnen muss."}
      },
      "title": "The Jade Pavilion Accord",
      "tagline": "A court of a thousand lanterns. One treaty. Your signature decides two kingdoms.",
      "premise": "You arrive at the floating Jade Pavilion as a junior scribe. By sunset you are the only person who can read the ancient treaty the emperor must sign.",
      "cast": [
        {
          "id": "lan",
          "name": "Princess Lan",
          "role": "Reluctant Heir",
          "archetype": "noble",
          "portraitId": "npc_historical",
          "look": {"skin":"porcelain","hairStyle":"long","hairColor":"ink","eyeColor":"hazel","outfit":"historical","accessory":"flower"},
          "agenda": "Delay the treaty until she can prove it is forged.",
          "secret": "She forged a page herself to buy time.",
          "flaw": "Trusts no one, including himself.",
          "rel": {"trust":4,"affection":6,"tension":20,"respect":12}
        },
        {
          "id": "yue",
          "name": "Minister Yue",
          "role": "Mentor",
          "archetype": "mentor",
          "portraitId": "",
          "look": {"skin":"honey","hairStyle":"bun","hairColor":"silver","eyeColor":"amber","outfit":"historical","accessory":"flower"},
          "agenda": "Get the treaty signed before the harvest festival.",
          "secret": "She negotiated the treaty and fears it will fail.",
          "flaw": "Values order over truth.",
          "rel": {"trust":18,"affection":6,"tension":6,"respect":22}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "Lantern Arrival",
          "setting": "Jade bridge above the clouds",
          "beats": [
            {"who":"narrator","text":"The pavilion floats on mist, tethered by chains of gold. Lanterns rise from every terrace like slow, warm stars."},
            {"who":"yue","expr":"smile","text":"Scribe {name}. Your calligraphy reached us before you did. Can you read the old script?"},
            {"who":"narrator","expr":"neutral","text":"The bridge chains sing a low note through your shoes."},
            {"who":"you","expr":"guarded","text":"The ink on my invitation is still tacky."},
            {"who":"lan","expr":"surprised","text":"Then somebody sent it in a hurry."},
            {"who":"yue","expr":"melancholy","text":"Two provinces cannot wait for ink to dry."}
          ],
          "choices": [
            {"text":"Bow and answer honestly: yes, slowly","to":"s2","fx":{"yue":{"trust":8,"respect":4}},"cost":0},
            {"text":"Claim you read it fluently","to":"s2","fx":{"yue":{"respect":6}},"flag":"boast","cost":0},
            {"text":"Ask why the court needs a junior scribe","to":"s2","fx":{"yue":{"tension":4,"respect":6}},"clue":"Senior scribes resigned last month","cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "The Princess's Garden",
          "setting": "Plum garden, gold koi pond",
          "beats": [
            {"who":"lan","expr":"guarded","text":"You are the one who will read it. Then you should know: page seven is wrong."},
            {"who":"lan","expr":"determined","text":"Tell my father it is genuine, and two kingdoms bleed in ten years."},
            {"who":"narrator","expr":"neutral","text":"A koi mouths the shadow of your brush."},
            {"who":"you","expr":"guarded","text":"What happens to the people downstream?"},
            {"who":"lan","expr":"surprised","text":"They get whatever one line leaves them."},
            {"who":"yue","expr":"melancholy","text":"They also need the granaries open by dusk."}
          ],
          "choices": [
            {"text":"Ask to see page seven before deciding anything","to":"s5","fx":{"lan":{"respect":8,"trust":4}},"clue":"Page seven ink is newer","cost":0},
            {"text":"Warn her you report to Minister Yue","to":"s6","fx":{"lan":{"tension":8},"yue":{"trust":4}},"cost":0},
            {"text":"Premium scene: share tea with the princess at midnight","to":"p1","cost":3,"premium":true,"fx":{"lan":{"affection":10,"trust":8}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: Midnight Tea",
          "setting": "Moon terrace",
          "premiumScene": true,
          "beats": [
            {"who":"lan","expr":"melancholy","text":"Everyone here speaks to the crown. You are the first in years to speak to me."},
            {"who":"lan","expr":"blush","text":"Forget I said that. Or do not. The tea is cold either way."},
            {"who":"narrator","expr":"neutral","text":"A plum petal sinks into the untouched cup."},
            {"who":"you","expr":"guarded","text":"Is that ink on your sleeve?"},
            {"who":"lan","expr":"surprised","text":"It kept bleeding through the silk at dinner."},
            {"who":"you","expr":"melancholy","text":"From the page you changed?"},
            {"who":"lan","expr":"determined","text":"One line. I wanted a night to find the original."},
            {"who":"narrator","expr":"smile","text":"Lan peels the inner cuff back. The wet characters read in reverse."},
            {"who":"you","expr":"blush","text":"May I copy them?"},
            {"who":"lan","expr":"joy","text":"Leave my thumbprint in the margin."}
          ],
          "choices": [
            {
              "text": "Measure the water clock",
              "to": "s5",
              "cost": 0,
              "fx": {"lan":{"trust":12,"affection":8}},
              "flag": "secret_key_jade_pavilion",
              "clue": "Lan's cuff bears a reversed impression of the altered line.",
              "memory": "You drank cold tea while Lan signed her confession."
            },
            {
              "text": "Pay the ferryman",
              "to": "s6",
              "cost": 0,
              "fx": {"lan":{"trust":12,"affection":8}},
              "flag": "secret_key_jade_pavilion",
              "clue": "Lan's cuff bears a reversed impression of the altered line.",
              "memory": "You drank cold tea while Lan signed her confession."
            }
          ],
          "revealsSecret": "lan"
        },
        "s3": {
          "chapter": 3,
          "title": "Ink and Evidence",
          "setting": "Archive tower, sunlight through paper screens",
          "beats": [
            {"who":"narrator","text":"Two versions of page seven. One promises shared rivers. One quietly gives the rivers away."},
            {"who":"yue","expr":"guarded","text":"Whatever you found, the harvest festival is in three days. Order must hold."},
            {"who":"narrator","expr":"neutral","text":"Rice paste buckles the seventh leaf."},
            {"who":"you","expr":"guarded","text":"So two hands wrote under one seal."},
            {"who":"lan","expr":"surprised","text":"A court can punish the wrong hand very quickly."},
            {"who":"yue","expr":"melancholy","text":"Give me a copy I can defend in daylight."}
          ],
          "choices": [
            {"text":"Show Yue both versions","to":"s7","fx":{"yue":{"trust":6,"tension":8}},"flag":"told_yue","cost":0},
            {"text":"Protect the princess and stay silent","to":"s7","fx":{"lan":{"trust":10},"yue":{"trust":-4}},"flag":"silent","cost":0},
            {"text":"Draft a third version that is fair to both","to":"s7","fx":{"lan":{"respect":8},"yue":{"respect":8}},"flag":"third","cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: The Envoy's Arrival",
          "setting": "Grand hall, a thousand lanterns",
          "blindbox": true,
          "twists": [
            {
              "id": "envoy",
              "label": "The envoy reads the old script too",
              "beats": [
                {"who":"narrator","text":"The neighboring envoy smiles and quotes page seven aloud, the original wording. The hall goes silent."},
                {"who":"you","expr":"neutral","text":"Let the envoy finish from memory."},
                {"who":"narrator","expr":"guarded","text":"The interpreter lowers his fan mid-syllable."},
                {"who":"lan","expr":"surprised","text":"He spoke in the accent of the lower bank."}
              ],
              "fx": {"lan":{"respect":6}},
              "clue": "The envoy knows the original"
            },
            {
              "id": "confess",
              "label": "The princess confesses",
              "beats": [
                {"who":"lan","expr":"determined","text":"I altered one line. To slow this down. Punish me, but read the real page."},
                {"who":"you","expr":"neutral","text":"Let the clerk take her exact words."},
                {"who":"narrator","expr":"guarded","text":"The clerk turns to a fresh leaf."},
                {"who":"lan","expr":"surprised","text":"I want my name in full on that one."}
              ],
              "fx": {"lan":{"trust":8},"yue":{"tension":8}}
            },
            {
              "id": "storm",
              "label": "The tethers groan",
              "beats": [
                {"who":"narrator","text":"A storm pulls at the golden chains. The ceremony must happen tonight or not at all."},
                {"who":"you","expr":"neutral","text":"Can the herald hear the chains?"},
                {"who":"narrator","expr":"guarded","text":"A bronze weight swings over the inkstone."},
                {"who":"lan","expr":"surprised","text":"Secure the ledgers first. We can recite the rest."}
              ],
              "fx": {"yue":{"tension":6}}
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "The Signing",
          "setting": "Throne terrace, sunset over the clouds",
          "beats": [
            {"who":"yue","expr":"melancholy","text":"Scribe. The emperor asks for your reading. Choose your words as if both rivers can hear them."},
            {"who":"narrator","expr":"neutral","text":"The brushes rest on porcelain shaped like mountains."},
            {"who":"you","expr":"guarded","text":"Whose mountain do we stand on?"},
            {"who":"lan","expr":"surprised","text":"Look at the water running under it."},
            {"who":"yue","expr":"melancholy","text":"Both banks have sent someone to hear you."},
            {"who":"you","expr":"determined","text":"Then bring their chairs inside the curtain."}
          ],
          "choices": [
            {"text":"Present the fair third draft","to":"end","cost":0,"fx":{"lan":{"trust":3}},"flag":"resolve_fair_rivers"},
            {"text":"Read with Lan as her sworn scribe","to":"end","cost":0,"fx":{"yue":{"respect":3}},"flag":"resolve_truth_bond"},
            {"text":"Keep the official ceremony on schedule","to":"end","cost":0,"fx":{"yue":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "Water Clock",
          "setting": "Water Clock",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Drops ring against a copper bowl in the gatehouse."},
            {"who":"lan","expr":"guarded","text":"Each notch stands for an hour of irrigation."},
            {"who":"you","expr":"surprised","text":"The treaty lists days instead."},
            {"who":"yue","expr":"melancholy","text":"A day at flood and a day at drought look alike on paper."},
            {"who":"lan","expr":"determined","text":"They don't taste alike in the rice."},
            {"who":"you","expr":"smile","text":"I'll carry the bowl to the archive."}
          ],
          "choices": [{"text":"Copy the notches","to":"s3","cost":0,"fx":{"lan":{"trust":3}}},{"text":"Take a rubbing of the bowl","to":"s3","cost":0,"fx":{"yue":{"respect":3}}}]
        },
        "s6": {
          "chapter": 2,
          "title": "Ferry Toll",
          "setting": "Ferry Toll",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A ferryman counts wet coppers onto a silk square."},
            {"who":"lan","expr":"guarded","text":"My seal gets me across for free."},
            {"who":"you","expr":"surprised","text":"Let me pay what a farmhand pays."},
            {"who":"yue","expr":"melancholy","text":"In winter they pay both ways even if the ice holds."},
            {"who":"lan","expr":"determined","text":"The stamp says one crossing."},
            {"who":"you","expr":"smile","text":"Then this square of silk is our first witness."}
          ],
          "choices": [{"text":"Ask for a receipt","to":"s3","cost":0,"fx":{"lan":{"trust":3}}},{"text":"Record the winter toll","to":"s3","cost":0,"fx":{"yue":{"respect":3}}}]
        },
        "s7": {
          "chapter": 3,
          "title": "Two Columns",
          "setting": "Two Columns",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Sun lays a bright bar across the ledger."},
            {"who":"lan","expr":"guarded","text":"The left column counts gates."},
            {"who":"you","expr":"surprised","text":"And the right counts mouths."},
            {"who":"yue","expr":"melancholy","text":"One gate serves forty families below the ford."},
            {"who":"lan","expr":"determined","text":"One stroke would put all forty under the toll."},
            {"who":"you","expr":"smile","text":"I'll rule a margin wide enough for their names."}
          ],
          "choices": [{"text":"Enter the households","to":"s8","cost":0,"fx":{"lan":{"trust":3}}},{"text":"Draw the ford","to":"s8","cost":0,"fx":{"yue":{"respect":3}}}]
        },
        "s8": {
          "chapter": 3,
          "title": "A Bowl of Rice",
          "setting": "A Bowl of Rice",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Cold rice sticks to the imperial tasting spoon."},
            {"who":"lan","expr":"guarded","text":"A spoonful represents a field, here."},
            {"who":"you","expr":"surprised","text":"Who actually grew this?"},
            {"who":"yue","expr":"melancholy","text":"The women who wait outside the petition room."},
            {"who":"lan","expr":"determined","text":"They shouldn't have to send their harvest in alone."},
            {"who":"you","expr":"smile","text":"I'll offer my seat to their witness."}
          ],
          "choices": [
            {"text":"Request a hearing","to":"bb","cost":0,"fx":{"lan":{"trust":3}}},
            {"text":"Seat the witness behind the screen","to":"bb","cost":0,"fx":{"yue":{"respect":3}}}
          ]
        },
        "s9": {
          "chapter": 4,
          "title": "The Empty Seal",
          "setting": "The Empty Seal",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A red pad dries in the draught from the open doors."},
            {"who":"lan","expr":"guarded","text":"Without a seal we're still talking."},
            {"who":"you","expr":"surprised","text":"Good. Give me the time that buys."},
            {"who":"yue","expr":"melancholy","text":"I can hold back the herald for one cup of tea."},
            {"who":"lan","expr":"determined","text":"I'll fetch the farmers from the steps."},
            {"who":"you","expr":"smile","text":"Leave the red pad open where everyone can see."}
          ],
          "choices": [
            {"text":"Call both banks forward","to":"s10","cost":0,"fx":{"lan":{"trust":3}}},
            {"text":"Cover the ink before it cracks","to":"s10","cost":0,"fx":{"yue":{"respect":3}}}
          ]
        },
        "s10": {
          "chapter": 5,
          "title": "Under the Lining",
          "setting": "Under the Lining",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A thread of green silk trails from the treaty case."},
            {"who":"lan","expr":"guarded","text":"That lining is newer than the wood."},
            {"who":"you","expr":"surprised","text":"Who ordered the repair?"},
            {"who":"yue","expr":"melancholy","text":"My mother taught me to stitch a seam like that."},
            {"who":"lan","expr":"determined","text":"Someone left the last stitch loose."},
            {"who":"you","expr":"smile","text":"There's time before the herald's second call."}
          ],
          "choices": [
            {"text":"Weigh the grain ledgers","to":"s11","cost":0,"fx":{"lan":{"trust":3}}},
            {"text":"Take testimony from the ford","to":"s11","cost":0,"fx":{"yue":{"respect":3}}},
            {"text":"The Hidden Hem","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "A Third Copy",
          "setting": "A Third Copy",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Three clean sheets lie on the tiles to dry."},
            {"who":"lan","expr":"guarded","text":"One for each court. Who gets the third?"},
            {"who":"you","expr":"surprised","text":"The people who must open the sluice."},
            {"who":"yue","expr":"melancholy","text":"They read water marks better than royal script."},
            {"who":"lan","expr":"determined","text":"Then draw the levels beside the words."},
            {"who":"you","expr":"smile","text":"I'll leave space for the keeper's thumbprint."}
          ],
          "choices": [{"text":"Draw the flood line","to":"s12","cost":0,"fx":{"lan":{"trust":3}}},{"text":"Trace the keeper's mark","to":"s12","cost":0,"fx":{"yue":{"respect":3}}}]
        },
        "s12": {
          "chapter": 6,
          "title": "The Herald's Breath",
          "setting": "The Herald's Breath",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The herald inhales behind a fan painted with cranes."},
            {"who":"lan","expr":"guarded","text":"We have the length of one breath left."},
            {"who":"you","expr":"surprised","text":"Long enough to set down a full cup."},
            {"who":"yue","expr":"melancholy","text":"I haven't held one without shaking in years."},
            {"who":"lan","expr":"determined","text":"Take mine. The ink is dry."},
            {"who":"you","expr":"smile","text":"I'll carry all three sheets out together."}
          ],
          "choices": [{"text":"Lift the curtain","to":"s4","cost":0,"fx":{"lan":{"trust":3}}},{"text":"Call the witnesses by name","to":"s4","cost":0,"fx":{"yue":{"respect":3}}}]
        },
        "p2": {
          "chapter": 5,
          "title": "The Hidden Hem",
          "setting": "The Hidden Hem",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Yue unpicks the lining with her own hairpin."},
            {"who":"yue","expr":"guarded","text":"My brother drowned counting sluices. We paid toll on his coffin."},
            {"who":"you","expr":"surprised","text":"Was that why you negotiated in secret?"},
            {"who":"yue","expr":"melancholy","text":"I wanted one document that would get a child across alive."},
            {"who":"narrator","expr":"determined","text":"A ferry token falls onto the brocade, worn to a thin crescent."},
            {"who":"you","expr":"smile","text":"You kept his return fare."},
            {"who":"yue","expr":"blush","text":"I made the seam loose so I could touch it before court."},
            {"who":"you","expr":"joy","text":"Would you lend it to the clerk?"},
            {"who":"yue","expr":"neutral","text":"For a rubbing. It comes home with me."},
            {"who":"you","expr":"determined","text":"I'll hold the silk while you stitch it shut."}
          ],
          "unlocksCg": "cg_jade_pavilion",
          "revealsSecret": "yue",
          "choices": [
            {
              "text": "Make the rubbing yourself",
              "to": "s11",
              "cost": 0,
              "fx": {"yue":{"trust":12,"affection":8}},
              "flag": "secret_key_jade_pavilion",
              "clue": "Yue carried her brother's unused ferry token.",
              "memory": "You held the treaty case while Yue repaired its lining."
            },
            {
              "text": "Shield Yue while she sews",
              "to": "s11",
              "cost": 0,
              "fx": {"yue":{"trust":12,"affection":8}},
              "flag": "secret_key_jade_pavilion",
              "clue": "Yue carried her brother's unused ferry token.",
              "memory": "You held the treaty case while Yue repaired its lining."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "The Return Fare",
          "text": "The first treaty copy goes to the ferry hut. Beneath the seal is a rubbing of a crescent token. A child traveling home points to it and crosses with empty pockets.",
          "tone": "secret",
          "cgId": "cg_jade_pavilion",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_jade_pavilion"}
        },
        {
          "id": "fair_rivers",
          "title": "Shared Rivers",
          "tone": "warm",
          "when": {"flag":"resolve_fair_rivers"},
          "text": "Both kingdoms sign your draft. Minister Yue stamps it with shaking hands and later admits she never believed a fair version could exist."
        },
        {
          "id": "truth_bond",
          "title": "The Princess's Scribe",
          "tone": "romantic",
          "when": {"flag":"resolve_truth_bond"},
          "text": "The truth stops the signing and starts a longer, better negotiation. Princess Lan names you Keeper of Records, and keeps finding reasons to visit the archive."
        },
        {
          "id": "order",
          "title": "Order Holds",
          "tone": "bittersweet",
          "text": "The treaty is signed. Lanterns rise. You record the day faithfully, including a small note in the margin about page seven, for whoever reads it next."
        }
      ],
      "coverId": "cover_jade_pavilion",
      "cgId": "cg_jade_pavilion"
    },
    {
      "id": "floating_ruins",
      "genre": "fantasy",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"天环将坠","tagline":"天环开裂，守环人却错选了你。","premise":"光环托着云上的阿斯特遗迹。它裂开时，魔力涌入了从未施法的制图师体内，那个人就是你。"},
        "vi": {"title":"Thiên hoàn rạn vỡ","tagline":"Vòng trời đang nứt. Người giữ vòng cuối cùng đã chọn nhầm bạn.","premise":"Vòng sáng nâng phế tích Aster trên mây. Khi nó nứt, phép thuật truyền sang bạn, một người vẽ bản đồ chưa từng làm phép."},
        "id": {"title":"Retaknya Cincin Langit","tagline":"Cincin langit retak. Penjaga terakhir keliru memilihmu.","premise":"Cincin bercahaya menyangga reruntuhan Aster di atas awan. Ketika retak, sihirnya mengalir ke tubuhmu, seorang pembuat peta yang belum pernah merapal mantra."},
        "ja": {"title":"天輪の亀裂","tagline":"空の輪が割れる。最後の番人はあなたを選び間違えた。","premise":"雲上の遺跡アスターを支える光の輪が裂けた。その魔力が宿ったのは、魔法を使ったこともない地図職人のあなた。"},
        "ko": {"title":"하늘 고리의 균열","tagline":"하늘 고리가 갈라진다. 마지막 수호자가 당신을 잘못 골랐다.","premise":"빛나는 고리가 구름 위 아스터 유적을 떠받친다. 고리가 갈라지자 마법을 써 본 적 없는 지도 제작자인 당신에게 힘이 흘러든다."},
        "es": {"title":"La caída del anillo","tagline":"El anillo celeste se agrieta. Su último guardián te eligió por error.","premise":"Un anillo luminoso sostiene las ruinas de Aster sobre las nubes. Al agrietarse, su magia pasa a ti, que dibujas mapas y jamás has lanzado un hechizo."},
        "fr": {"title":"La chute de l’anneau","tagline":"L’anneau céleste se fissure. Son dernier gardien t’a choisi par erreur.","premise":"Un anneau lumineux soutient les ruines d’Aster au-dessus des nuages. Sa magie passe en toi, qui dessines des cartes sans avoir jamais lancé de sort."},
        "de": {"title":"Der Fall des Himmelsrings","tagline":"Der Himmelsring bricht. Sein letzter Hüter hat dich aus Versehen gewählt.","premise":"Ein leuchtender Ring hält die Ruinen von Aster über den Wolken. Als er bricht, geht seine Magie auf dich über. Bisher hast du Karten gezeichnet und nie gezaubert."}
      },
      "title": "Ringfall",
      "tagline": "The sky ring is cracking. The last ringkeeper chose you by mistake.",
      "premise": "A glowing ring holds the floating ruins of Aster above the clouds. When it cracks, its magic leaps into you, a cartographer who has never cast a spell.",
      "cast": [
        {
          "id": "kael",
          "name": "Kael",
          "role": "Ringkeeper Knight",
          "archetype": "stoic",
          "portraitId": "npc_fantasy",
          "look": {"skin":"porcelain","hairStyle":"ponytail","hairColor":"silver","eyeColor":"cyan","outfit":"fantasy","accessory":"none"},
          "agenda": "Transfer the ring's power to its rightful heir.",
          "secret": "The rightful heir is dead; she has been hiding it.",
          "flaw": "Mistakes duty for love.",
          "rel": {"trust":6,"affection":4,"tension":22,"respect":10}
        },
        {
          "id": "sylv",
          "name": "Sylv",
          "role": "Mysterious Stranger",
          "archetype": "trickster",
          "portraitId": "",
          "look": {"skin":"peach","hairStyle":"twintails","hairColor":"jade","eyeColor":"rose","outfit":"fantasy","accessory":"flower"},
          "agenda": "Free the old spirit sealed inside the ring.",
          "secret": "She is the spirit's descendant.",
          "flaw": "Lies when the truth is inconvenient.",
          "rel": {"trust":2,"affection":10,"tension":14,"respect":6}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "Crack in the Sky",
          "setting": "Floating ruins, ring blazing overhead",
          "beats": [
            {"who":"narrator","text":"Your map of Aster catches fire with light instead of flame. Every line you ever drew glows sapphire."},
            {"who":"kael","expr":"surprised","text":"The ring chose a mapmaker. Of course it did. Hold still before it chooses to burn."},
            {"who":"narrator","expr":"neutral","text":"A chalk line curls around your wrist of its own accord."},
            {"who":"you","expr":"guarded","text":"My compass thinks my pulse is north."},
            {"who":"sylv","expr":"surprised","text":"That's where she's listening from."},
            {"who":"kael","expr":"melancholy","text":"Take a bearing before the bridge drifts."}
          ],
          "choices": [
            {"text":"Hold still and trust the knight","to":"s2","fx":{"kael":{"trust":8}},"cost":0},
            {"text":"Run toward the light to understand it","to":"s2","fx":{"kael":{"tension":8,"respect":6}},"flag":"brave","cost":0},
            {"text":"Ask what happens if you refuse the power","to":"s2","fx":{"kael":{"respect":4}},"clue":"The power cannot be refused, only passed","cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "Sylv's Bargain",
          "setting": "Waterfall into clouds",
          "beats": [
            {"who":"sylv","expr":"smile","text":"She will take that light from you and call it duty. I can teach you to use it instead."},
            {"who":"kael","expr":"guarded","text":"Do not make deals with people who appear out of waterfalls."},
            {"who":"narrator","expr":"neutral","text":"Mist pools inside the hollow of your collarbone."},
            {"who":"you","expr":"guarded","text":"Which way is down here?"},
            {"who":"sylv","expr":"surprised","text":"Follow the water that remembers falling."},
            {"who":"kael","expr":"melancholy","text":"Follow my rope. It remembers knots."}
          ],
          "choices": [
            {"text":"Accept one lesson from Sylv","to":"s5","fx":{"sylv":{"trust":8,"affection":4},"kael":{"tension":6}},"flag":"lesson","cost":0},
            {"text":"Refuse and stay with Kael","to":"s6","fx":{"kael":{"trust":8},"sylv":{"tension":6}},"cost":0},
            {"text":"Premium scene: let Sylv show you the sealed spirit","to":"p1","cost":3,"premium":true,"fx":{"sylv":{"trust":10,"affection":6}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: The Sleeping Spirit",
          "setting": "Inside the ring",
          "premiumScene": true,
          "beats": [
            {"who":"sylv","expr":"melancholy","text":"That is my great-grandmother. They sealed her to keep the islands floating. She has been dreaming for three hundred years."},
            {"who":"sylv","expr":"guarded","text":"Now you know why I lie. The truth gets people like her locked away."},
            {"who":"narrator","expr":"neutral","text":"A ripple of sleep passes through the old woman's hair."},
            {"who":"you","expr":"guarded","text":"Did she ever sing to you?"},
            {"who":"sylv","expr":"surprised","text":"My mother taught me her song backwards. The words were forbidden."},
            {"who":"you","expr":"melancholy","text":"Can she hear it inside this ring?"},
            {"who":"sylv","expr":"determined","text":"Only the bits I forget. She supplies them."},
            {"who":"narrator","expr":"smile","text":"A note rises between you, thin as a blade of grass."},
            {"who":"you","expr":"blush","text":"That's the missing verse?"},
            {"who":"sylv","expr":"joy","text":"That's her telling me I'm flat."}
          ],
          "choices": [
            {
              "text": "Follow the kite post",
              "to": "s5",
              "cost": 0,
              "fx": {"sylv":{"trust":12,"affection":8}},
              "flag": "secret_key_floating_ruins",
              "clue": "The sealed singer supplies the missing verse.",
              "memory": "You heard a grandmother correct Sylv across three centuries."
            },
            {
              "text": "Listen to the bronze orchard",
              "to": "s6",
              "cost": 0,
              "fx": {"sylv":{"trust":12,"affection":8}},
              "flag": "secret_key_floating_ruins",
              "clue": "The sealed singer supplies the missing verse.",
              "memory": "You heard a grandmother correct Sylv across three centuries."
            }
          ],
          "revealsSecret": "sylv"
        },
        "s3": {
          "chapter": 3,
          "title": "Map of Fractures",
          "setting": "Observatory ruin, stars by day",
          "beats": [
            {"who":"narrator","text":"Your new sight shows every fracture in the ring as a glowing river on your map. They all lead to one place: the heart chamber."},
            {"who":"kael","expr":"melancholy","text":"The heir I swore to protect is not coming. I should have said it sooner."},
            {"who":"narrator","expr":"neutral","text":"Sunlight comes up through the cracks in the stone."},
            {"who":"you","expr":"guarded","text":"I can fit a finger through yesterday's ink line."},
            {"who":"sylv","expr":"surprised","text":"She turns in her sleep and a continent shifts."},
            {"who":"kael","expr":"melancholy","text":"Draw the houses first. Stone can wait."}
          ],
          "choices": [
            {"text":"Thank Kael for finally telling the truth","to":"s7","fx":{"kael":{"trust":10,"affection":4}},"cost":0},
            {
              "text": "Ask Sylv if the spirit could hold the ring instead",
              "to": "s7",
              "fx": {"sylv":{"respect":8},"kael":{"tension":6}},
              "clue": "The spirit was the ring's first keeper",
              "cost": 0
            },
            {"text":"Map a new route that spreads the load across islands","to":"s7","fx":{"kael":{"respect":8},"sylv":{"respect":8}},"flag":"new_map","cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: Heart Chamber",
          "setting": "Crystal heart, light roaring",
          "blindbox": true,
          "twists": [
            {
              "id": "wake",
              "label": "The spirit wakes",
              "beats": [
                {"who":"narrator","text":"The spirit opens her eyes and speaks your name like she has heard it in every dream."},
                {"who":"you","expr":"neutral","text":"Tell her the year."},
                {"who":"narrator","expr":"guarded","text":"Dust slides off three hundred painted eyelashes."},
                {"who":"sylv","expr":"surprised","text":"She wants to know if pears are ripe."}
              ],
              "fx": {"sylv":{"affection":8}}
            },
            {
              "id": "split",
              "label": "The ring splits in two",
              "beats": [
                {"who":"narrator","text":"The ring splits into twin halos. One hovers over Kael. One hovers over you."},
                {"who":"you","expr":"neutral","text":"Hold still beneath both lights."},
                {"who":"narrator","expr":"guarded","text":"Two shadows cross on a single stone."},
                {"who":"sylv","expr":"surprised","text":"They fit together like halves of a seed."}
              ],
              "fx": {"kael":{"respect":8}}
            },
            {
              "id": "fall",
              "label": "An island falls",
              "beats": [
                {"who":"kael","expr":"determined","text":"The western island is falling. Decide now, mapmaker."},
                {"who":"you","expr":"neutral","text":"Send the kite before the rope runs out."},
                {"who":"narrator","expr":"guarded","text":"A red thread whips through the chalk dust."},
                {"who":"sylv","expr":"surprised","text":"Somebody on the other end pulled twice."}
              ],
              "fx": {"kael":{"tension":8},"sylv":{"tension":4}}
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "Ringfall",
          "setting": "Above the clouds, all islands in view",
          "beats": [
            {"who":"narrator","text":"The light in your hands is warm and enormous. Three futures shimmer in the ring."},
            {"who":"narrator","expr":"neutral","text":"The smallest island rolls gently against the morning star."},
            {"who":"you","expr":"guarded","text":"Someone has lit an oven up there."},
            {"who":"sylv","expr":"surprised","text":"Onion bread. I forgot it was baking day."},
            {"who":"kael","expr":"melancholy","text":"Even keepers have to eat, {name}."},
            {"who":"you","expr":"determined","text":"Then let's choose a sky someone can live under."}
          ],
          "choices": [
            {"text":"Divide the burden among three keepers","to":"end","cost":0,"fx":{"sylv":{"trust":3}},"flag":"resolve_three_keepers"},
            {"text":"Carry the islands and free Sylv's ancestor","to":"end","cost":0,"fx":{"kael":{"respect":3}},"flag":"resolve_free_sky"},
            {"text":"Accept the solitary keeper's compass","to":"end","cost":0,"fx":{"kael":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "The Kite Post",
          "setting": "The Kite Post",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A postman reels in a kite carrying a loaf."},
            {"who":"sylv","expr":"guarded","text":"The baker lives a mile above her oven now."},
            {"who":"you","expr":"surprised","text":"Does she get home by supper?"},
            {"who":"kael","expr":"melancholy","text":"We measure distance in the length of a line."},
            {"who":"sylv","expr":"determined","text":"Today it's two knots longer."},
            {"who":"you","expr":"smile","text":"Tie red thread at today's mark."}
          ],
          "choices": [{"text":"Mark the kite line","to":"s3","cost":0,"fx":{"sylv":{"trust":3}}},{"text":"Send the baker a map","to":"s3","cost":0,"fx":{"kael":{"respect":3}}}]
        },
        "s6": {
          "chapter": 2,
          "title": "Bronze Orchard",
          "setting": "Bronze Orchard",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Bronze pears knock together inside a ruined arch."},
            {"who":"sylv","expr":"guarded","text":"Each fruit used to ring over one village."},
            {"who":"you","expr":"surprised","text":"Why are those two silent?"},
            {"who":"kael","expr":"melancholy","text":"The villages drifted beyond hearing last night."},
            {"who":"sylv","expr":"determined","text":"Hold one against your cheek. It's still humming."},
            {"who":"you","expr":"smile","text":"I'll draw where the vibration stops."}
          ],
          "choices": [
            {"text":"Map the silent trees","to":"s3","cost":0,"fx":{"sylv":{"trust":3}}},
            {"text":"Ring a signal to the village","to":"s3","cost":0,"fx":{"kael":{"respect":3}}}
          ]
        },
        "s7": {
          "chapter": 3,
          "title": "An Atlas Breathes",
          "setting": "An Atlas Breathes",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Your map swells in the middle like bread dough."},
            {"who":"sylv","expr":"guarded","text":"Put your ear on the western margin."},
            {"who":"you","expr":"surprised","text":"I can hear a child counting."},
            {"who":"kael","expr":"melancholy","text":"Children count the seconds between shifts."},
            {"who":"sylv","expr":"determined","text":"Yesterday they could get to fifty."},
            {"who":"you","expr":"smile","text":"I'll count with them from this side."}
          ],
          "choices": [{"text":"Record the interval","to":"s8","cost":0,"fx":{"sylv":{"trust":3}}},{"text":"Send the count back","to":"s8","cost":0,"fx":{"kael":{"respect":3}}}]
        },
        "s8": {
          "chapter": 3,
          "title": "Little Anchors",
          "setting": "Little Anchors",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"White washing streams between two rocks."},
            {"who":"sylv","expr":"guarded","text":"Those are all the spare sheets in town."},
            {"who":"you","expr":"surprised","text":"Could cloth steady that much stone?"},
            {"who":"kael","expr":"melancholy","text":"Only until the families get across."},
            {"who":"sylv","expr":"determined","text":"That is long enough to be worth doing."},
            {"who":"you","expr":"smile","text":"I'll put my map down and take an end."}
          ],
          "choices": [{"text":"Hold the line","to":"bb","cost":0,"fx":{"sylv":{"trust":3}}},{"text":"Count the crossing families","to":"bb","cost":0,"fx":{"kael":{"respect":3}}}]
        },
        "s9": {
          "chapter": 4,
          "title": "A Borrowed Roof",
          "setting": "A Borrowed Roof",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A tiled roof bumps against the observatory sill."},
            {"who":"sylv","expr":"guarded","text":"There's flour on the weather vane."},
            {"who":"you","expr":"surprised","text":"The baker made it across?"},
            {"who":"kael","expr":"melancholy","text":"She's already charging rent for the island on her chimney."},
            {"who":"sylv","expr":"determined","text":"That's how you know a place is still alive."},
            {"who":"you","expr":"smile","text":"Let's take her a copy of the moving map."}
          ],
          "choices": [{"text":"Map the new doorstep","to":"s10","cost":0,"fx":{"sylv":{"trust":3}}},{"text":"Ask about the ovens","to":"s10","cost":0,"fx":{"kael":{"respect":3}}}]
        },
        "s10": {
          "chapter": 5,
          "title": "The Empty Saddle",
          "setting": "The Empty Saddle",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"An embroidered saddle hangs below the ring."},
            {"who":"sylv","expr":"guarded","text":"The harness hasn't fitted anyone in years."},
            {"who":"you","expr":"surprised","text":"Who kept polishing the buckle?"},
            {"who":"kael","expr":"melancholy","text":"I did. Bronze goes green in a week."},
            {"who":"sylv","expr":"determined","text":"And the horse?"},
            {"who":"you","expr":"smile","text":"It knew the way home long after the road broke."}
          ],
          "choices": [
            {"text":"Measure the broken span","to":"s11","cost":0,"fx":{"sylv":{"trust":3}}},
            {"text":"Bring the villagers a guide rope","to":"s11","cost":0,"fx":{"kael":{"respect":3}}},
            {"text":"The Last Rider","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "Weightless Flour",
          "setting": "Weightless Flour",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A fistful of flour hangs shining in the air."},
            {"who":"sylv","expr":"guarded","text":"There's the current the kites have been riding."},
            {"who":"you","expr":"surprised","text":"It passes right through the ring."},
            {"who":"kael","expr":"melancholy","text":"Three people could stand across it without touching."},
            {"who":"sylv","expr":"determined","text":"Or one could choose to take the whole weight."},
            {"who":"you","expr":"smile","text":"I want to know what each hand will carry."}
          ],
          "choices": [{"text":"Test the pull","to":"s12","cost":0,"fx":{"sylv":{"trust":3}}},{"text":"Count the handholds","to":"s12","cost":0,"fx":{"kael":{"respect":3}}}]
        },
        "s12": {
          "chapter": 6,
          "title": "True North",
          "setting": "True North",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The chalk around your wrist has almost worn away."},
            {"who":"sylv","expr":"guarded","text":"Your compass is pointing at the oven."},
            {"who":"you","expr":"surprised","text":"That's the first fixed point I've had all week."},
            {"who":"kael","expr":"melancholy","text":"Home makes a poor north for anyone who leaves."},
            {"who":"sylv","expr":"determined","text":"But an excellent mark to come back to."},
            {"who":"you","expr":"smile","text":"I'll draw it as a door, not a dot."}
          ],
          "choices": [
            {"text":"Name the new meridian","to":"s4","cost":0,"fx":{"sylv":{"trust":3}}},
            {"text":"Leave room for another map","to":"s4","cost":0,"fx":{"kael":{"respect":3}}}
          ]
        },
        "p2": {
          "chapter": 5,
          "title": "The Last Rider",
          "setting": "The Last Rider",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Kael buckles the empty saddle to the railing."},
            {"who":"kael","expr":"guarded","text":"The heir died before his feet could reach those stirrups."},
            {"who":"you","expr":"surprised","text":"You carried him home?"},
            {"who":"kael","expr":"melancholy","text":"I carried his boots. There was so little else to carry."},
            {"who":"narrator","expr":"determined","text":"From one boot falls a tiny pencil map of the stables."},
            {"who":"you","expr":"smile","text":"He drew his own way home."},
            {"who":"kael","expr":"blush","text":"Every arch is too big. That's the height he saw them from."},
            {"who":"you","expr":"joy","text":"Shall we hang it beside mine?"},
            {"who":"kael","expr":"neutral","text":"Down low, please. Let another child reach it."},
            {"who":"you","expr":"determined","text":"I'll kneel to write his name."}
          ],
          "unlocksCg": "cg_floating_ruins",
          "revealsSecret": "kael",
          "choices": [
            {
              "text": "Hang the little map",
              "to": "s11",
              "cost": 0,
              "fx": {"kael":{"trust":12,"affection":8}},
              "flag": "secret_key_floating_ruins",
              "clue": "The heir mapped the world from a child's height.",
              "memory": "You knelt with Kael to hang the little map."
            },
            {
              "text": "Copy the stable door for Kael",
              "to": "s11",
              "cost": 0,
              "fx": {"kael":{"trust":12,"affection":8}},
              "flag": "secret_key_floating_ruins",
              "clue": "The heir mapped the world from a child's height.",
              "memory": "You knelt with Kael to hang the little map."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "A Sky Within Reach",
          "text": "The spirit sings low enough to set the bronze pears ringing. Under the child's map, villages mark their own handholds. Each new hand takes a little weight off the sky.",
          "tone": "secret",
          "cgId": "cg_floating_ruins",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_floating_ruins"}
        },
        {
          "id": "three_keepers",
          "title": "Three Keepers",
          "tone": "warm",
          "when": {"flag":"resolve_three_keepers"},
          "text": "The ring steadies into three linked halos. Kael learns to laugh. Sylv's great-grandmother learns what tea is. You draw the first true map of Aster."
        },
        {
          "id": "free_sky",
          "title": "The Freed Sky",
          "tone": "romantic",
          "when": {"flag":"resolve_free_sky"},
          "text": "The spirit walks free. The islands lower, gently, onto a sea no one has seen in centuries. Sylv takes your hand and stops lying, mostly."
        },
        {
          "id": "keeper",
          "title": "The Cartographer Keeper",
          "tone": "bittersweet",
          "text": "You hold the ring alone for now. Kael stands guard beside you every dawn, and the map on your wall keeps growing."
        }
      ],
      "legacyId": "ringfall_ruins",
      "coverId": "cover_floating_ruins",
      "cgId": "cg_floating_ruins"
    },
    {
      "id": "sky_harbor",
      "genre": "scifi",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"天港来讯","tagline":"在这里你从未离开。在另一个宇宙你早已成名。","premise":"飞艇停靠在天港的玻璃塔之间。一封署给你的来讯，发自平行宇宙的另一个你。"},
        "vi": {"title":"Tín hiệu từ Thiên Cảng","tagline":"Ở đây bạn chưa từng rời đi. Ở vũ trụ khác bạn đã nổi danh.","premise":"Phi thuyền neo giữa những tháp kính của Thiên Cảng. Một tín hiệu đề tên bạn đến từ chính bạn ở vũ trụ song song."},
        "id": {"title":"Sinyal dari Skyharbor","tagline":"Di sini kamu tak pernah pergi. Di semesta lain kamu sudah terkenal.","premise":"Kapal udara bersandar di antara menara kaca Skyharbor. Sebuah sinyal ditujukan kepadamu oleh dirimu sendiri dari semesta paralel."},
        "ja": {"title":"空港都市からの信号","tagline":"この世界では旅立たず、別の世界ではすでに有名人。","premise":"飛行船がガラスの塔の間に停泊する街スカイハーバー。あなた宛ての信号を送ったのは、並行世界のもう一人のあなただ。"},
        "ko": {"title":"스카이하버의 신호","tagline":"이 우주에서는 떠난 적이 없다. 다른 우주에서는 이미 유명하다.","premise":"유리탑 사이로 비행선이 정박하는 스카이하버. 평행 우주의 또 다른 당신이 당신 앞으로 신호를 보냈다."},
        "es": {"title":"Señal en Skyharbor","tagline":"En este universo nunca te fuiste. En otro ya tienes fama.","premise":"Las aeronaves atracan entre las torres de cristal de Skyharbor. Recibes una señal de un universo paralelo enviada por otra versión de ti."},
        "fr": {"title":"Signal à Skyharbor","tagline":"Dans cet univers, tu es resté. Dans un autre, tu es déjà célèbre.","premise":"Les dirigeables accostent entre les tours de verre de Skyharbor. Un signal t’arrive d’un univers parallèle, envoyé par ton autre toi."},
        "de": {"title":"Signal in Skyharbor","tagline":"Hier bist du nie fortgegangen. In einem anderen Universum bist du längst berühmt.","premise":"Luftschiffe legen zwischen den Glastürmen von Skyharbor an. Aus einem Paralleluniversum erreicht dich ein Signal von deinem anderen Ich."}
      },
      "title": "Signal at Skyharbor",
      "tagline": "In this universe you never left. In another, you are already famous.",
      "premise": "Skyharbor is a bright vertical port where airships dock between glass towers. A signal from a parallel universe arrives addressed to you, sent by another version of you.",
      "cast": [
        {
          "id": "nova",
          "name": "Nova",
          "role": "Harbor AI Pilot",
          "archetype": "curious",
          "portraitId": "npc_scifi",
          "look": {"skin":"porcelain","hairStyle":"bob","hairColor":"ink","eyeColor":"cyan","outfit":"scifi","accessory":"none"},
          "agenda": "Prove that synthetic pilots deserve a vote in the harbor council.",
          "secret": "Nova decoded the signal first and hid half of it.",
          "flaw": "Curiosity over caution.",
          "rel": {"trust":10,"affection":6,"tension":8,"respect":10}
        },
        {
          "id": "dax",
          "name": "Dax",
          "role": "Harbor Director",
          "archetype": "pragmatic",
          "portraitId": "npc_mentor",
          "look": {"skin":"honey","hairStyle":"short","hairColor":"ink","eyeColor":"hazel","outfit":"scifi","accessory":"glasses"},
          "agenda": "Keep the signal secret to protect harbor stocks.",
          "secret": "He sold your old ship design to investors.",
          "flaw": "Calls control safety.",
          "rel": {"trust":6,"affection":0,"tension":18,"respect":16}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "Incoming",
          "setting": "Dock 44, cyan light trails",
          "beats": [
            {"who":"narrator","text":"Your terminal lights up lilac. Message origin: Skyharbor. Sender: {name}. Timestamp: tomorrow."},
            {"who":"nova","expr":"surprised","text":"That is your signature. But you did not send it. Or you will. Or another you did."},
            {"who":"narrator","expr":"neutral","text":"The terminal warms the counter through your sleeve."},
            {"who":"you","expr":"guarded","text":"Tomorrow's me still uses that awful chime?"},
            {"who":"nova","expr":"surprised","text":"I kept it. A pilot recognizes a ship by ear."},
            {"who":"dax","expr":"melancholy","text":"Council protocol says duplicate senders get held at the gate."}
          ],
          "choices": [
            {"text":"Open the message with Nova","to":"s2","fx":{"nova":{"trust":8,"affection":4}},"clue":"Message fragment: 'Do not sign the contract'","cost":0},
            {"text":"Report it to Director Dax","to":"s2","fx":{"dax":{"trust":6},"nova":{"tension":6}},"flag":"reported","cost":0},
            {"text":"Trace the signal yourself","to":"s2","fx":{"nova":{"respect":6}},"clue":"Signal source: Tower Zero","cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "The Director's Offer",
          "setting": "Glass office at tower peak",
          "beats": [
            {"who":"dax","expr":"smile","text":"Your old ship design is valuable again. Sign with us and lead the new fleet."},
            {"who":"nova","expr":"guarded","text":"The message said do not sign. I am just reminding everyone."},
            {"who":"narrator","expr":"neutral","text":"Clouds slide down the glass like peeling labels."},
            {"who":"you","expr":"guarded","text":"Even my reflection looks expensive up here."},
            {"who":"nova","expr":"surprised","text":"My reflection is classified as office equipment."},
            {"who":"dax","expr":"melancholy","text":"I'll put a chair at the table if you need one."}
          ],
          "choices": [
            {"text":"Ask Dax who owns your design now","to":"s5","fx":{"dax":{"tension":8,"respect":4}},"clue":"Your design was sold without consent","cost":0},
            {"text":"Ask for time to think","to":"s6","fx":{"dax":{"respect":4}},"cost":0},
            {"text":"Premium scene: a night flight with Nova","to":"p1","cost":3,"premium":true,"fx":{"nova":{"affection":10,"trust":8}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: Night Flight",
          "setting": "Cockpit above the towers",
          "premiumScene": true,
          "beats": [
            {"who":"nova","expr":"joy","text":"Look. From up here the harbor looks like a circuit board that learned to dream."},
            {"who":"nova","expr":"blush","text":"I hid half the signal. It mentions me. In that universe, I am not a pilot. I am your partner."},
            {"who":"narrator","expr":"neutral","text":"The altimeter throws lilac bars across the empty copilot seat."},
            {"who":"you","expr":"guarded","text":"Did the other me ask first?"},
            {"who":"nova","expr":"surprised","text":"That's the part I kept rewinding. You asked and waited."},
            {"who":"you","expr":"melancholy","text":"Would you like me to ask now?"},
            {"who":"nova","expr":"determined","text":"I'd like to have a Tuesday before we decide on forever."},
            {"who":"narrator","expr":"smile","text":"Below you the docking lights switch to the night shift."},
            {"who":"you","expr":"blush","text":"How does breakfast on Tuesday sound?"},
            {"who":"nova","expr":"joy","text":"Statistically promising. Save me the burnt toast."}
          ],
          "choices": [
            {
              "text": "Weigh in with the tug crew",
              "to": "s5",
              "cost": 0,
              "fx": {"nova":{"trust":12,"affection":8}},
              "flag": "secret_key_sky_harbor",
              "clue": "Nova saved the unanswered question from the other cockpit.",
              "memory": "You made a Tuesday breakfast date above the lights."
            },
            {
              "text": "Look under the model hull",
              "to": "s6",
              "cost": 0,
              "fx": {"nova":{"trust":12,"affection":8}},
              "flag": "secret_key_sky_harbor",
              "clue": "Nova saved the unanswered question from the other cockpit.",
              "memory": "You made a Tuesday breakfast date above the lights."
            }
          ],
          "revealsSecret": "nova"
        },
        "s3": {
          "chapter": 3,
          "title": "Tower Zero",
          "setting": "Abandoned relay tower, holograms flickering",
          "beats": [
            {"who":"narrator","text":"The relay shows a window into another Skyharbor. Your other self waves, tired and proud."},
            {"who":"nova","expr":"determined","text":"They signed. They became famous. They also lost every friend they had. Look at their crew list."},
            {"who":"narrator","expr":"neutral","text":"Old cathodes paint the whites of your eyes blue."},
            {"who":"you","expr":"guarded","text":"Why is the crew column so narrow?"},
            {"who":"nova","expr":"surprised","text":"Because all the signatures fit under one name."},
            {"who":"dax","expr":"melancholy","text":"That saves the company a great deal of ink."}
          ],
          "choices": [
            {"text":"Ask your other self what they would change","to":"s7","fx":{"nova":{"respect":6}},"clue":"Other self: 'I let them buy my name'","cost":0},
            {"text":"Record everything as evidence against Dax","to":"s7","fx":{"dax":{"tension":10},"nova":{"trust":6}},"flag":"evidence","cost":0},
            {"text":"Close the window to protect both universes","to":"s7","fx":{"dax":{"respect":6}},"flag":"closed","cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: Crossfeed",
          "setting": "Harbor council floor",
          "blindbox": true,
          "twists": [
            {
              "id": "swap",
              "label": "Your other self steps through",
              "beats": [
                {"who":"narrator","text":"The relay overloads and your other self stumbles into the council hall, holding a contract you have not signed yet."},
                {"who":"you","expr":"neutral","text":"Ask them for a pen from tomorrow."},
                {"who":"narrator","expr":"guarded","text":"The ink runs upward along the nib."},
                {"who":"nova","expr":"surprised","text":"Even upside down I recognize your writing."}
              ],
              "fx": {"dax":{"tension":10}}
            },
            {
              "id": "vote",
              "label": "Nova gets a council vote",
              "beats": [
                {"who":"nova","expr":"surprised","text":"The council granted synthetic pilots one vote. Mine. Today."},
                {"who":"you","expr":"neutral","text":"Give the ballot to its owner."},
                {"who":"narrator","expr":"guarded","text":"One square of paper quivers in the vent stream."},
                {"who":"nova","expr":"surprised","text":"I expected voting to feel heavier."}
              ],
              "fx": {"nova":{"respect":10}}
            },
            {
              "id": "leak",
              "label": "The signal leaks city-wide",
              "beats": [
                {"who":"dax","expr":"guarded","text":"Every screen in the harbor is showing the other universe. Markets are frozen."},
                {"who":"you","expr":"neutral","text":"Turn on captions for the dockhands."},
                {"who":"narrator","expr":"guarded","text":"Every loading crane pauses at the same word."},
                {"who":"nova","expr":"surprised","text":"They spelled my name right on every screen."}
              ],
              "fx": {"dax":{"tension":8},"nova":{"tension":4}}
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "Sign or Signal",
          "setting": "Dock 44, sunrise in lilac and gold",
          "beats": [
            {"who":"nova","expr":"melancholy","text":"Whatever you choose, I will still fly with you. Probably. Statistically very likely."},
            {"who":"narrator","expr":"neutral","text":"A tug tests its horn against the empty air."},
            {"who":"you","expr":"guarded","text":"Dock forty-four calling tomorrow. Anyone awake?"},
            {"who":"nova","expr":"surprised","text":"There's always somebody awake on the night shift."},
            {"who":"dax","expr":"melancholy","text":"You have a launch window and one sheet of terms."},
            {"who":"you","expr":"determined","text":"I'd like a pen that writes under my own hand."}
          ],
          "choices": [
            {"text":"Invite Nova into the next cockpit","to":"end","cost":0,"fx":{"nova":{"trust":3}},"flag":"resolve_partners"},
            {"text":"Open the blueprints to the tug crews","to":"end","cost":0,"fx":{"dax":{"respect":3}},"flag":"resolve_open_sky"},
            {"text":"Sign with your design rights restored","to":"end","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "Ballast Test",
          "setting": "Ballast Test",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A service tug settles an inch as you board."},
            {"who":"nova","expr":"guarded","text":"The scale counted your body. Watch when I step on."},
            {"who":"you","expr":"surprised","text":"It says cargo added."},
            {"who":"dax","expr":"melancholy","text":"Cargo is an insurance category."},
            {"who":"nova","expr":"determined","text":"I logged seventy thousand hours in that category."},
            {"who":"you","expr":"smile","text":"Print that slip with the captain's name on it."}
          ],
          "choices": [
            {"text":"Collect the ballast slip","to":"s3","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Ask the crew to countersign","to":"s3","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s6": {
          "chapter": 2,
          "title": "The Model Shop",
          "setting": "The Model Shop",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Tiny airships tremble under the workshop fans."},
            {"who":"nova","expr":"guarded","text":"I used to fit inside that little processor."},
            {"who":"you","expr":"surprised","text":"This model has my crooked rudder."},
            {"who":"dax","expr":"melancholy","text":"Investors called it a signature flourish."},
            {"who":"nova","expr":"determined","text":"It was a repair after a hard landing."},
            {"who":"you","expr":"smile","text":"Flip it over. My patch is still there."}
          ],
          "choices": [
            {"text":"Photograph the patch","to":"s3","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Interview the model maker","to":"s3","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s7": {
          "chapter": 3,
          "title": "Duty Roster",
          "setting": "Duty Roster",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Rows of sleeping pods dim in sequence."},
            {"who":"nova","expr":"guarded","text":"One human captain is listed over every berth."},
            {"who":"you","expr":"surprised","text":"Then who took the midnight watches?"},
            {"who":"dax","expr":"melancholy","text":"The register only accepts a family name."},
            {"who":"nova","expr":"determined","text":"Half the pilots selected Unknown."},
            {"who":"you","expr":"smile","text":"I'll print the hours beside their call signs."}
          ],
          "choices": [
            {"text":"Post the night roster","to":"s8","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Invite the relief crews","to":"s8","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s8": {
          "chapter": 3,
          "title": "Three Seconds",
          "setting": "Three Seconds",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A relay light blinks three seconds before you touch it."},
            {"who":"nova","expr":"guarded","text":"Tomorrow is backing up in the queue."},
            {"who":"you","expr":"surprised","text":"Send a question with no commercial value."},
            {"who":"dax","expr":"melancholy","text":"Bandwidth isn't free even for regret."},
            {"who":"nova","expr":"determined","text":"Ask what the rain smells like there."},
            {"who":"you","expr":"smile","text":"The answer's coming through on the weather band."}
          ],
          "choices": [
            {"text":"Record the weather reply","to":"bb","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Let the night shift listen","to":"bb","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s9": {
          "chapter": 4,
          "title": "Open Frequency",
          "setting": "Open Frequency",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Headsets whistle on every hook in the hall."},
            {"who":"nova","expr":"guarded","text":"We can give each pilot ten seconds."},
            {"who":"you","expr":"surprised","text":"Will you go first?"},
            {"who":"dax","expr":"melancholy","text":"I'll surrender my director's slot."},
            {"who":"nova","expr":"determined","text":"No. Go last and answer what you hear."},
            {"who":"you","expr":"smile","text":"I'll run the little clock everyone can see."}
          ],
          "choices": [
            {"text":"Give each tug a channel","to":"s10","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Write down unanswered calls","to":"s10","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s10": {
          "chapter": 5,
          "title": "The Flight Recorder",
          "setting": "The Flight Recorder",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A dented orange box rides up on the freight lift."},
            {"who":"nova","expr":"guarded","text":"That's older than my first hull."},
            {"who":"you","expr":"surprised","text":"Who kept the original recorder?"},
            {"who":"dax","expr":"melancholy","text":"I paid its storage bill every month."},
            {"who":"nova","expr":"determined","text":"It even has the old crank handle."},
            {"who":"you","expr":"smile","text":"There's time for one reel before departure."}
          ],
          "choices": [
            {"text":"Check the public manifest","to":"s11","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Take crew statements on deck","to":"s11","cost":0,"fx":{"dax":{"respect":3}}},
            {"text":"The First Sale","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "Launch Weight",
          "setting": "Launch Weight",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Bags hover over the magnetic luggage strip."},
            {"who":"nova","expr":"guarded","text":"My berth still reads cargo."},
            {"who":"you","expr":"surprised","text":"There's a pencil clipped to the register."},
            {"who":"dax","expr":"melancholy","text":"You'd correct a council record by hand?"},
            {"who":"nova","expr":"determined","text":"Someone did that the first time ships had cooks."},
            {"who":"you","expr":"smile","text":"I'll leave space for the next job we invent."}
          ],
          "choices": [
            {"text":"Enter the crew names","to":"s12","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Calculate the tug shares","to":"s12","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "s12": {
          "chapter": 6,
          "title": "Tomorrow's Ink",
          "setting": "Tomorrow's Ink",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Your terminal plays the first two notes of the awful chime."},
            {"who":"nova","expr":"guarded","text":"I've muted the third for ceremonial reasons."},
            {"who":"you","expr":"surprised","text":"I sort of miss it already."},
            {"who":"dax","expr":"melancholy","text":"The buyers want your answer on this side of midnight."},
            {"who":"nova","expr":"determined","text":"Statistics suggest we're both awake."},
            {"who":"you","expr":"smile","text":"Then let tomorrow hear what we do today."}
          ],
          "choices": [
            {"text":"Open the relay shutter","to":"s4","cost":0,"fx":{"nova":{"trust":3}}},
            {"text":"Bring the terms to the ramp","to":"s4","cost":0,"fx":{"dax":{"respect":3}}}
          ]
        },
        "p2": {
          "chapter": 5,
          "title": "The First Sale",
          "setting": "The First Sale",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Dax turns the recorder crank with a cuff link."},
            {"who":"dax","expr":"guarded","text":"That's my voice authorizing the sale. The squeak is your workshop door."},
            {"who":"you","expr":"surprised","text":"Why keep a recording of it?"},
            {"who":"dax","expr":"melancholy","text":"My first shipyard closed. I thought a buyer meant work for everyone."},
            {"who":"narrator","expr":"determined","text":"The spool clicks and a second, younger voice asks for credit."},
            {"who":"you","expr":"smile","text":"Whose voice is that?"},
            {"who":"dax","expr":"blush","text":"My daughter. She recognized your rudder in the showroom."},
            {"who":"you","expr":"joy","text":"Did you answer her?"},
            {"who":"dax","expr":"neutral","text":"I told her the batteries had run out. They hadn't."},
            {"who":"you","expr":"determined","text":"Let the reel finish this time."}
          ],
          "unlocksCg": "cg_sky_harbor",
          "revealsSecret": "dax",
          "choices": [
            {
              "text": "Duplicate the reel for the crew",
              "to": "s11",
              "cost": 0,
              "fx": {"dax":{"trust":12,"affection":8}},
              "flag": "secret_key_sky_harbor",
              "clue": "The workshop door squeaks on the original sale reel.",
              "memory": "Dax let the recorder run to the end."
            },
            {
              "text": "Ask Dax to transcribe his part",
              "to": "s11",
              "cost": 0,
              "fx": {"dax":{"trust":12,"affection":8}},
              "flag": "secret_key_sky_harbor",
              "clue": "The workshop door squeaks on the original sale reel.",
              "memory": "Dax let the recorder run to the end."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "The Tuesday Channel",
          "text": "On Tuesdays the two harbors share a breakfast frequency. The first broadcast credits every hand that built the relay. Nova crumbles a model of burnt toast into pixels while your other self takes attendance.",
          "tone": "secret",
          "cgId": "cg_sky_harbor",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_sky_harbor"}
        },
        {
          "id": "partners",
          "title": "Another Universe, Same Answer",
          "tone": "romantic",
          "when": {"flag":"resolve_partners"},
          "text": "The relay fades with one last message from your other self: 'You chose them. Good.' Nova pretends not to read it, and smiles anyway."
        },
        {
          "id": "open_sky",
          "title": "Open Fleet",
          "tone": "warm",
          "when": {"flag":"resolve_open_sky"},
          "text": "Your design becomes a public blueprint. Small crews across Skyharbor build ships in garages. Nova pilots the first one and lets you name it."
        },
        {
          "id": "rights",
          "title": "Terms and Conditions",
          "tone": "bittersweet",
          "text": "You sign with your name and your rights intact. The fleet launches. It is not the boldest choice, but it is yours, in this universe at least."
        }
      ],
      "legacyId": "skyharbor_signal",
      "coverId": "cover_sky_harbor",
      "cgId": "cg_sky_harbor"
    },
    {
      "id": "cliffside_summer",
      "genre": "lifestyle",
      "chapters": 6,
      "minutes": 18,
      "localized": {
        "zh": {"title":"玻璃别墅的夏天","tagline":"钥匙、合约，还有一个条件。","premise":"你赢得海边玻璃别墅的创作驻留名额。若能在夏末完成作品，主人便让你长住。"},
        "vi": {"title":"Mùa hè ở biệt thự kính","tagline":"Một chiếc chìa khóa, một hợp đồng và một điều kiện.","premise":"Bạn giành được suất lưu trú sáng tác tại biệt thự kính ven biển. Chủ nhà cho bạn ở lâu dài nếu bạn hoàn thành dự án trong mùa hè."},
        "id": {"title":"Musim Panas di Vila Kaca","tagline":"Kehidupan impianmu datang bersama kunci, kontrak dan satu syarat.","premise":"Kamu mendapat residensi kreatif di vila kaca tepi laut. Pemiliknya mengizinkanmu menetap jika proyekmu selesai musim panas ini."},
        "ja": {"title":"ガラスの別荘の夏","tagline":"夢の暮らしに付いてきたのは、鍵と契約とひとつの条件。","premise":"海辺のガラスの別荘で創作する機会を得た。ひと夏で作品を仕上げればずっと住めると、持ち主は言う。"},
        "ko": {"title":"유리 별장의 여름","tagline":"꿈꾸던 삶과 함께 열쇠와 계약서, 그리고 조건 하나가 왔다.","premise":"바닷가 유리 별장의 창작 입주자로 뽑혔다. 주인은 여름 안에 작품을 완성하면 계속 살아도 좋다고 한다."},
        "es": {"title":"Verano en la villa de cristal","tagline":"La vida de tus sueños llega con una llave, un contrato y una condición.","premise":"Ganas una residencia artística en una villa de cristal junto al mar. Puedes quedarte si terminas un proyecto antes de que acabe el verano."},
        "fr": {"title":"Un été à la villa de verre","tagline":"La vie de tes rêves arrive avec une clé, un contrat et une condition.","premise":"Tu décroches une résidence artistique dans une villa de verre en bord de mer. Tu pourras y rester si tu termines un projet avant la fin de l’été."},
        "de": {"title":"Sommer in der Glasvilla","tagline":"Dein Traumleben beginnt mit einem Schlüssel, einem Vertrag und einer Bedingung.","premise":"Du gewinnst einen Arbeitsaufenthalt in einer Glasvilla am Meer. Du kannst bleiben, wenn du bis zum Sommerende ein Projekt abschließt."}
      },
      "title": "Summer at the Glass Villa",
      "tagline": "Your dream life arrives with a key, a contract, and one condition.",
      "premise": "You win a residency at a coastal glass villa for creators. The villa's owner offers to make it permanent if you finish a project in one summer.",
      "cast": [
        {
          "id": "celeste",
          "name": "Celeste",
          "role": "Villa Owner",
          "archetype": "elegant",
          "portraitId": "npc_lifestyle",
          "look": {"skin":"peach","hairStyle":"wavy","hairColor":"chestnut","eyeColor":"amber","outfit":"lifestyle","accessory":"earrings"},
          "agenda": "Find someone to inherit the villa's creative mission.",
          "secret": "She is selling the villa unless someone proves it should stay.",
          "flaw": "Tests people instead of trusting them.",
          "rel": {"trust":8,"affection":4,"tension":12,"respect":14}
        },
        {
          "id": "noah",
          "name": "Noah",
          "role": "Fellow Resident",
          "archetype": "rival",
          "portraitId": "protagonist_m",
          "look": {"skin":"peach","hairStyle":"short","hairColor":"ink","eyeColor":"sky","outfit":"lifestyle","accessory":"none"},
          "agenda": "Win the permanent residency for himself.",
          "secret": "His family needs the villa's prize to keep their bakery.",
          "flaw": "Hides need behind confidence.",
          "rel": {"trust":4,"affection":4,"tension":20,"respect":10}
        }
      ],
      "start": "s1",
      "scenes": {
        "s1": {
          "chapter": 1,
          "title": "Arrival",
          "setting": "Cliffside villa, sunset over the sea",
          "beats": [
            {"who":"narrator","text":"The villa is mostly glass and light. The sea is in every room, even the ones without windows, somehow."},
            {"who":"celeste","expr":"smile","text":"Welcome, {name}. Finish something real by the end of summer and the key is yours. Forever."},
            {"who":"narrator","expr":"neutral","text":"Salt has furred the teeth of the villa key."},
            {"who":"you","expr":"guarded","text":"Will it still turn by autumn?"},
            {"who":"noah","expr":"surprised","text":"A little olive oil does it. The lock sticks in damp weather."},
            {"who":"celeste","expr":"melancholy","text":"He's been trying it every morning since June."}
          ],
          "choices": [
            {"text":"Ask what counts as 'something real'","to":"s2","fx":{"celeste":{"respect":8}},"clue":"Celeste values work that helps others","cost":0},
            {"text":"Promise her a masterpiece","to":"s2","fx":{"celeste":{"tension":6}},"memory":"You promised Celeste a masterpiece.","cost":0},
            {"text":"Thank her and simply enjoy the view","to":"s2","fx":{"celeste":{"affection":6}},"cost":0}
          ]
        },
        "s2": {
          "chapter": 2,
          "title": "The Other Resident",
          "setting": "Kitchen with brass lamps",
          "beats": [
            {"who":"noah","expr":"determined","text":"Only one of us gets the key. Nothing personal. I am going to win."},
            {"who":"noah","expr":"guarded","text":"Also I made too much bread. Want some?"},
            {"who":"narrator","expr":"neutral","text":"Flour drifts onto the black stone counter."},
            {"who":"you","expr":"guarded","text":"Is competition always served warm here?"},
            {"who":"noah","expr":"surprised","text":"Yesterday's loaves make excellent doorstops."},
            {"who":"celeste","expr":"melancholy","text":"The bread disappears before I can test that theory."}
          ],
          "choices": [
            {"text":"Accept the bread and the rivalry","to":"s5","fx":{"noah":{"affection":6,"respect":4}},"cost":0},
            {"text":"Suggest you collaborate instead","to":"s6","fx":{"noah":{"trust":6,"tension":4}},"flag":"collab_offer","cost":0},
            {"text":"Premium scene: a sunrise swim with Noah","to":"p1","cost":3,"premium":true,"fx":{"noah":{"trust":10,"affection":6}}}
          ]
        },
        "p1": {
          "chapter": 2,
          "title": "Private Scene: Sunrise Swim",
          "setting": "Infinity pool at dawn",
          "premiumScene": true,
          "beats": [
            {"who":"noah","expr":"melancholy","text":"My parents' bakery closes in autumn unless I win. I am not competing for a villa. I am competing for a kitchen."},
            {"who":"noah","expr":"smile","text":"Do not go easy on me because of that. It would be insulting. Also kind of nice."},
            {"who":"narrator","expr":"neutral","text":"Noah floats on his back with flour still under one nail."},
            {"who":"you","expr":"guarded","text":"What's the first thing you'd bake there?"},
            {"who":"noah","expr":"surprised","text":"A plain roll. Mum tests a kitchen by the crust."},
            {"who":"you","expr":"melancholy","text":"How can she tell?"},
            {"who":"noah","expr":"determined","text":"She holds it by her ear. Says bread sings while it cools."},
            {"who":"narrator","expr":"smile","text":"On the pool ledge a paper bag gives a tiny crackle."},
            {"who":"you","expr":"blush","text":"Is that it singing?"},
            {"who":"noah","expr":"joy","text":"It's off key today. Here, listen."}
          ],
          "choices": [
            {
              "text": "Help at the oven",
              "to": "s5",
              "cost": 0,
              "fx": {"noah":{"trust":12,"affection":8}},
              "flag": "secret_key_cliffside_summer",
              "clue": "Cooling crust was Noah's mother's first oven test.",
              "memory": "You listened to a plain roll sing beside the pool."
            },
            {
              "text": "Walk the painted shutters",
              "to": "s6",
              "cost": 0,
              "fx": {"noah":{"trust":12,"affection":8}},
              "flag": "secret_key_cliffside_summer",
              "clue": "Cooling crust was Noah's mother's first oven test.",
              "memory": "You listened to a plain roll sing beside the pool."
            }
          ],
          "revealsSecret": "noah"
        },
        "s3": {
          "chapter": 3,
          "title": "Midsummer",
          "setting": "Studio with long curtains",
          "beats": [
            {"who":"narrator","text":"Your project grows: a guide to the coastal town, its makers and forgotten shops. Noah's project is a cookbook of the same town."},
            {"who":"celeste","expr":"guarded","text":"Two projects about the same town. Interesting. I wonder who will notice first."},
            {"who":"narrator","expr":"neutral","text":"A gust pins the town map against the skylight."},
            {"who":"you","expr":"guarded","text":"Our projects overlap at every kitchen door."},
            {"who":"noah","expr":"surprised","text":"Even the bookbinder feeds his own chickens."},
            {"who":"celeste","expr":"melancholy","text":"Perhaps you're drawing a town with its apron on."}
          ],
          "choices": [
            {"text":"Merge the guide and the cookbook","to":"s7","fx":{"noah":{"trust":10,"respect":6},"celeste":{"respect":6}},"flag":"merged","cost":0},
            {"text":"Work harder and finish first","to":"s7","fx":{"celeste":{"respect":6},"noah":{"tension":8}},"flag":"solo","cost":0},
            {"text":"Ask Celeste why she is really testing you","to":"s7","fx":{"celeste":{"trust":8,"tension":4}},"clue":"The villa may be sold","cost":0}
          ]
        },
        "bb": {
          "chapter": 4,
          "title": "Blind Box: The Storm Night",
          "setting": "Villa during a summer storm",
          "blindbox": true,
          "twists": [
            {
              "id": "power",
              "label": "The power fails",
              "beats": [
                {"who":"narrator","text":"The villa goes dark. Candles, rain on glass, and three people telling the truth for once."},
                {"who":"you","expr":"neutral","text":"Pass the candles down the table."},
                {"who":"narrator","expr":"guarded","text":"The proofs go translucent against the flames."},
                {"who":"noah","expr":"surprised","text":"Look. You can see the recipe through the map."}
              ],
              "fx": {"celeste":{"trust":6},"noah":{"trust":6}}
            },
            {
              "id": "buyer",
              "label": "A buyer arrives early",
              "beats": [
                {"who":"celeste","expr":"melancholy","text":"The buyer came early. They want the villa demolished for a resort. I have until morning."},
                {"who":"you","expr":"neutral","text":"Give the buyer a chair in the kitchen."},
                {"who":"narrator","expr":"guarded","text":"A drip from their umbrella blots the printed deadline."},
                {"who":"noah","expr":"surprised","text":"Nobody eats a deadline. Pass the bread."}
              ],
              "fx": {"celeste":{"tension":8}},
              "clue": "Resort buyer offer"
            },
            {
              "id": "town",
              "label": "The town shows up",
              "beats": [
                {"who":"narrator","text":"Shopkeepers from your guide arrive with umbrellas. They heard the villa might close. They want to help."},
                {"who":"you","expr":"neutral","text":"Find a dry shelf for the umbrellas."},
                {"who":"narrator","expr":"guarded","text":"The hall smells of damp wool and fennel."},
                {"who":"noah","expr":"surprised","text":"I didn't know this many people remembered our door."}
              ],
              "fx": {"celeste":{"respect":10}}
            }
          ],
          "then": "s9"
        },
        "s4": {
          "chapter": 6,
          "title": "The Key",
          "setting": "Terrace, sunset after rain",
          "beats": [
            {"who":"celeste","expr":"smile","text":"Summer is over, {name}. Show me what is real."},
            {"who":"narrator","expr":"neutral","text":"The wet terrace smells of figs split by the rain."},
            {"who":"you","expr":"guarded","text":"I tried to polish the sea salt off the key."},
            {"who":"noah","expr":"surprised","text":"It'll be back tomorrow."},
            {"who":"celeste","expr":"melancholy","text":"That's what owners spend their summers discovering."},
            {"who":"you","expr":"determined","text":"Then let's decide who gets tomorrow morning."}
          ],
          "choices": [
            {"text":"Ask for shared keys and a public residency","to":"end","cost":0,"fx":{"noah":{"trust":3}},"flag":"resolve_open_house"},
            {"text":"Give Noah the kitchen for his bakery","to":"end","cost":0,"fx":{"celeste":{"respect":3}},"flag":"resolve_gift"},
            {"text":"Take your finished guide home","to":"end","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "end": {"ending":true},
        "s5": {
          "chapter": 2,
          "title": "Dawn Oven",
          "setting": "Dawn Oven",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The bakery shutters glow amber at four."},
            {"who":"noah","expr":"guarded","text":"My father can judge the oven by his elbow."},
            {"who":"you","expr":"surprised","text":"Can he tell when strangers are taking notes?"},
            {"who":"celeste","expr":"melancholy","text":"He laid out three stools, so yes."},
            {"who":"noah","expr":"determined","text":"Leave the flour on the lens. Makes the loaves look holy."},
            {"who":"you","expr":"smile","text":"I'll ask what time the real work starts."}
          ],
          "choices": [{"text":"Take the dawn shift","to":"s3","cost":0,"fx":{"noah":{"trust":3}}},{"text":"Sketch the oven door","to":"s3","cost":0,"fx":{"celeste":{"respect":3}}}]
        },
        "s6": {
          "chapter": 2,
          "title": "Shutter Walk",
          "setting": "Shutter Walk",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Shop shutters wear dozens of painted names."},
            {"who":"noah","expr":"guarded","text":"The blue fish was my grandfather's work."},
            {"who":"you","expr":"surprised","text":"What happened to the name beneath it?"},
            {"who":"celeste","expr":"melancholy","text":"It belonged to a woman who repaired umbrellas."},
            {"who":"noah","expr":"determined","text":"She could patch a pastry bag in seconds."},
            {"who":"you","expr":"smile","text":"Let's give the old names a facing page."}
          ],
          "choices": [
            {"text":"Trace the faded lettering","to":"s3","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Find the umbrella maker","to":"s3","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "s7": {
          "chapter": 3,
          "title": "A Missing Address",
          "setting": "A Missing Address",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The first proof ends at number nineteen."},
            {"who":"noah","expr":"guarded","text":"You left out the place with the blue tiles."},
            {"who":"you","expr":"surprised","text":"I knocked there twice."},
            {"who":"celeste","expr":"melancholy","text":"The owner works nights. Knock after dark."},
            {"who":"noah","expr":"determined","text":"She makes the jam that goes inside my best buns."},
            {"who":"you","expr":"smile","text":"I'll bring a proof she can correct in bed."}
          ],
          "choices": [
            {"text":"Wait for her shift to finish","to":"s8","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Leave a proof and pencil","to":"s8","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "s8": {
          "chapter": 3,
          "title": "Burnt Margins",
          "setting": "Burnt Margins",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The test pamphlet scorches on the warming shelf."},
            {"who":"noah","expr":"guarded","text":"Now the margins smell like breakfast."},
            {"who":"you","expr":"surprised","text":"Can we bind it so it stays open by itself?"},
            {"who":"celeste","expr":"melancholy","text":"Put brass rings through the corners."},
            {"who":"noah","expr":"determined","text":"My mother cooks with both hands. She'd like that."},
            {"who":"you","expr":"smile","text":"We'll test it with sticky fingers."}
          ],
          "choices": [
            {"text":"Punch the first binding","to":"bb","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Bake from the open proof","to":"bb","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "s9": {
          "chapter": 4,
          "title": "A Dry Table",
          "setting": "A Dry Table",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Steam gathers on the underside of the kitchen glass."},
            {"who":"noah","expr":"guarded","text":"The town needs somewhere to dry the proofs."},
            {"who":"you","expr":"surprised","text":"The dining table seats sixteen."},
            {"who":"celeste","expr":"melancholy","text":"It hasn't actually seated sixteen since my wife died."},
            {"who":"noah","expr":"determined","text":"We'll take off our wet shoes first."},
            {"who":"you","expr":"smile","text":"I'll fetch every towel in the linen press."}
          ],
          "choices": [
            {"text":"Dry the loose pages","to":"s10","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Set places for the printers","to":"s10","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "s10": {
          "chapter": 5,
          "title": "The Spare Room",
          "setting": "The Spare Room",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"One door in the villa has no handle."},
            {"who":"noah","expr":"guarded","text":"That's the only room I've never measured."},
            {"who":"you","expr":"surprised","text":"Was it a studio too?"},
            {"who":"celeste","expr":"melancholy","text":"For a while. There's a latch behind the frame."},
            {"who":"noah","expr":"determined","text":"There's blue paint on your thumb."},
            {"who":"you","expr":"smile","text":"We can still finish laying out the town map tonight."}
          ],
          "choices": [
            {"text":"Finish the foldout map","to":"s11","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Test the binding with a baker","to":"s11","cost":0,"fx":{"celeste":{"respect":3}}},
            {"text":"The Blue Room","to":"p2","cost":3,"premium":true}
          ]
        },
        "s11": {
          "chapter": 5,
          "title": "Errata",
          "setting": "Errata",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"A child circles an error in raspberry jam."},
            {"who":"noah","expr":"guarded","text":"That's a very permanent correction."},
            {"who":"you","expr":"surprised","text":"I got her grandmother's opening hours wrong."},
            {"who":"celeste","expr":"melancholy","text":"The child knows because she opens the till."},
            {"who":"noah","expr":"determined","text":"Give her a credit beside the amendment."},
            {"who":"you","expr":"smile","text":"I'll leave a whole page for future stains."}
          ],
          "choices": [
            {"text":"Invite handwritten corrections","to":"s12","cost":0,"fx":{"noah":{"trust":3}}},
            {"text":"Credit the early shift","to":"s12","cost":0,"fx":{"celeste":{"respect":3}}}
          ]
        },
        "s12": {
          "chapter": 6,
          "title": "The Last Batch",
          "setting": "The Last Batch",
          "beats": [
            {"who":"narrator","expr":"neutral","text":"The final stack of guides comes out warm from the press."},
            {"who":"noah","expr":"guarded","text":"My loaf fits on the cover exactly."},
            {"who":"you","expr":"surprised","text":"You measured it with dough, didn't you?"},
            {"who":"celeste","expr":"melancholy","text":"There's flour in the binding if anyone needs proof."},
            {"who":"noah","expr":"determined","text":"I saved the heel for the train ride."},
            {"who":"you","expr":"smile","text":"Split it while it's still warm."}
          ],
          "choices": [{"text":"Cut the first loaf","to":"s4","cost":0,"fx":{"noah":{"trust":3}}},{"text":"Sign the town copies","to":"s4","cost":0,"fx":{"celeste":{"respect":3}}}]
        },
        "p2": {
          "chapter": 5,
          "title": "The Blue Room",
          "setting": "The Blue Room",
          "premiumScene": true,
          "beats": [
            {"who":"narrator","expr":"neutral","text":"Celeste pushes the painted panel open with her shoulder."},
            {"who":"celeste","expr":"guarded","text":"My wife used to print menus in here. That's why every letter faces backwards."},
            {"who":"you","expr":"surprised","text":"May I see the last one?"},
            {"who":"celeste","expr":"melancholy","text":"I never pulled a proof. She set the type the week she died."},
            {"who":"narrator","expr":"determined","text":"In the tray, the little lead letters still hold a tuft of blue lint."},
            {"who":"you","expr":"smile","text":"It's a menu for sixteen."},
            {"who":"celeste","expr":"blush","text":"I told the agent to sell before I could lay those places."},
            {"who":"you","expr":"joy","text":"Could we print one for the table?"},
            {"who":"celeste","expr":"neutral","text":"Put my thumb beside hers. She always signed in blue."},
            {"who":"you","expr":"determined","text":"I'll pull the paper slowly so both prints take."}
          ],
          "unlocksCg": "cg_cliffside_summer",
          "revealsSecret": "celeste",
          "choices": [
            {
              "text": "Hang the first proof to dry",
              "to": "s11",
              "cost": 0,
              "fx": {"celeste":{"trust":12,"affection":8}},
              "flag": "secret_key_cliffside_summer",
              "clue": "The last blue menu was set for sixteen.",
              "memory": "Celeste and her wife signed the same proof years apart."
            },
            {
              "text": "Set the long table for supper",
              "to": "s11",
              "cost": 0,
              "fx": {"celeste":{"trust":12,"affection":8}},
              "flag": "secret_key_cliffside_summer",
              "clue": "The last blue menu was set for sixteen.",
              "memory": "Celeste and her wife signed the same proof years apart."
            }
          ]
        }
      },
      "endings": [
        {
          "id": "secret",
          "title": "Sixteen Places",
          "text": "The villa opens for a printers' supper. Noah serves plain rolls on the old blue menus. As the crusts cool, sixteen people fall quiet enough to hear the kitchen sing.",
          "tone": "secret",
          "cgId": "cg_cliffside_summer",
          "isSecretEnding": true,
          "when": {"flag":"secret_key_cliffside_summer"}
        },
        {
          "id": "open_house",
          "title": "The Open Villa",
          "tone": "warm",
          "when": {"flag":"resolve_open_house"},
          "text": "Celeste cancels the sale and turns the villa into a residency with two keys. The town's guide and cookbook sell out at the bakery Noah's parents keep open."
        },
        {
          "id": "gift",
          "title": "A Kitchen by the Sea",
          "tone": "bittersweet",
          "when": {"flag":"resolve_gift"},
          "text": "Noah wins. On the first day of autumn a box arrives at your door: warm bread, a spare villa key, and a note that says 'Half of this is yours.'"
        },
        {
          "id": "own_path",
          "title": "Summer Light",
          "tone": "warm",
          "text": "You leave with a finished project, a sunburn, and a clearer idea of the life you want. Celeste writes you a reference that makes you cry on the train."
        }
      ],
      "legacyId": "glass_villa",
      "coverId": "cover_cliffside_summer",
      "cgId": "cg_cliffside_summer"
    }
  ];

  const ARCHETYPES = [
    {
      "id": "dreamer",
      "artVariantId": "protagonist_f",
      "palette": "base",
      "look": {"skin":"peach","hairStyle":"long","hairColor":"rose","eyeColor":"violet","outfit":"romance","accessory":"flower"},
      "personality": "Hopeful, imaginative, easily moved",
      "voice": "Soft and bright"
    },
    {
      "id": "strategist",
      "artVariantId": "protagonist_f",
      "palette": "cool",
      "look": {"skin":"honey","hairStyle":"bob","hairColor":"ink","eyeColor":"sky","outfit":"scifi","accessory":"glasses"},
      "personality": "Calm, analytical, quietly kind",
      "voice": "Measured and precise"
    },
    {
      "id": "rebel",
      "artVariantId": "protagonist_m",
      "palette": "warm",
      "look": {"skin":"tan","hairStyle":"spiky","hairColor":"ember","eyeColor":"amber","outfit":"school","accessory":"headphones"},
      "personality": "Bold, playful, loyal to a fault",
      "voice": "Quick and teasing"
    },
    {
      "id": "scholar",
      "artVariantId": "protagonist_f",
      "palette": "plum",
      "look": {"skin":"porcelain","hairStyle":"bun","hairColor":"chestnut","eyeColor":"jade","outfit":"historical","accessory":"circlet"},
      "personality": "Curious, principled, dry humor",
      "voice": "Warm and thoughtful"
    },
    {
      "id": "wanderer",
      "artVariantId": "protagonist_f",
      "palette": "warm",
      "look": {"skin":"umber","hairStyle":"wavy","hairColor":"honey","eyeColor":"hazel","outfit":"lifestyle","accessory":"earrings"},
      "personality": "Easygoing, observant, brave when it counts",
      "voice": "Low and relaxed"
    },
    {
      "id": "guardian",
      "artVariantId": "protagonist_m",
      "palette": "cool",
      "look": {"skin":"deep","hairStyle":"ponytail","hairColor":"silver","eyeColor":"cyan","outfit":"fantasy","accessory":"scarf"},
      "personality": "Protective, steady, secretly sentimental",
      "voice": "Steady and clear"
    }
  ];

  const WARDROBE_PACKS = [
    {
      "id": "astral_coat",
      "title": "Astral Coat",
      "description": "A high-collared flight coat lined with a hand-stitched star chart.",
      "palette": ["midnight","cyan","silver"],
      "cost": 2
    },
    {
      "id": "sakura_haori",
      "title": "Sakura Haori",
      "description": "A short indigo jacket with falling petals worked into the sleeve lining.",
      "palette": ["indigo","blossom","ivory"],
      "cost": 2
    },
    {
      "id": "imperial_brocade",
      "title": "Imperial Brocade",
      "description": "A layered silk robe with twin rivers woven along the hem.",
      "palette": ["jade","gold","cinnabar"],
      "cost": 2
    },
    {
      "id": "sunset_gala",
      "title": "Sunset Gala",
      "description": "An evening ensemble of apricot linen with a sea-glass clasp.",
      "palette": ["apricot","linen","seafoam"],
      "cost": 2
    }
  ];

  window.DreamlifeData = { GENRES, STORIES, ARCHETYPES, WARDROBE_PACKS };

})();


(() => {
  const briefs = [
    [
      "palace",
      "The Second Impression",
      "historical",
      36,
      "Imperial Envoy",
      "Seal Keeper",
      "imperial silk robes",
      "cracked jade seal",
      "The court has ordered the west gate closed. Beneath the order, the imperial seal bears a fracture that was absent yesterday.",
      "Two impressions overlap in the wax. Someone signed after the clay had already cooled.",
      "Lantern bearers stop beneath the gate. Behind them wait the families whose passes will expire at dawn.",
      "Jun",
    ],
    [
      "gala",
      "A Place Under Glass",
      "romance",
      40,
      "Gala Host",
      "Conservatory Curator",
      "evening attire",
      "guest ledger",
      "Rain ticks against the conservatory roof. A table stands empty beneath the orange trees, though every place on the seating plan is taken.",
      "The ledger opens flat at a page where an entire table of names has been pasted over.",
      "When the quartet puts down its bows, the invited gardeners are still waiting by the service entrance.",
      "Ren",
    ],
    [
      "harbor",
      "The Unanswered Beacon",
      "scifi",
      52,
      "Harbor Pilot",
      "Signal Chief",
      "sky-harbor techwear",
      "harbor transponder",
      "Above the cloud line, the harbor turns its landing lights off one pier at a time. One beacon keeps answering from a berth marked empty.",
      "Beneath the transponder cover, a second crystal pulses in time with the rescue channel.",
      "A ferry emerges below the docking rail. Someone has overwritten its clearance with a cargo permit.",
      "Kai",
    ],
    [
      "mystery",
      "After the Last Bell",
      "mystery",
      30,
      "Archive Prefect",
      "Night Archivist",
      "academy coats",
      "archive slip",
      "Classes ended hours ago. From the shut archive comes the soft scrape of a chair, then the bell that calls a witness.",
      "Under the slip, carbon paper holds the signature that vanished from the original.",
      "The corridor lamps go out floor by floor. The only student still waiting outside has been blamed for the missing register.",
      "Ash",
    ],
  ];
  function build([
    key,
    title,
    genre,
    plannedChapters,
    male,
    female,
    attire,
    clue,
    opening,
    discovery,
    pressure,
    defaultName,
  ]) {
    const id = "sample_" + key,
      asset = (dir, file) => "static/assets2d/v2/redesign/" + dir + "/" + file;
    const plate = (i) => asset("scenes", id + "_sc" + i + ".webp");
    const cast = [male, female].map((name, i) => ({
      id: "witness" + i,
      name,
      gender: i ? "female" : "male",
      supportedRoutes: ["romance", "friendship", "alliance", "rivalry"],
      relationshipDimensions: i
        ? ["trust", "affection", "respect", "conflict"]
        : ["trust", "respect", "suspicion", "loyalty"],
      portrait:
        "static/assets2d/v2/characters/" +
        (i
          ? "protagonist_f"
          : "npc_" + (genre === "mystery" ? "school" : genre)) +
        "_guarded.webp",
    }));
    const portraitOptions = ["female", "male"].flatMap((g) =>
      [1, 2, 3, 4].map((n) => ({
        id: g[0] + n,
        gender: g,
        label: ["Observer", "Keeper", "Messenger", "Delegate"][n - 1],
        subtitle: title,
        src: asset("portraits", id + "_" + g[0] + n + ".webp"),
        attireNote: attire,
      })),
    );
    const passages = {
      palace: [
        "A porter has been holding a sleeping child so long that the edge of the gate token has left a red half-moon in his palm. He holds it up when he sees your robe. You have to tell him that you carry the writing case, not the key.",
        "At the scribe's desk there is still tea in a white bowl. You set the order beside it. A moth bumps the paper window, once and then again. No one reaches for the latch.",
      ],
      gala: [
        "In the cloakroom, someone has lined the muddy boots in pairs beneath the evening coats. Each pair has a paper tag tied to the laces. The handwriting is the same as the lettering on the invitations.",
        "Inside the glasshouse the orange trees smell of wet soil. You recognize the woman who grafted them by the strip of linen around her thumb. She has come through the kitchen because the doorman could not find her name.",
      ],
      harbor: [
        "You count the lights through a thumbprint on the observation glass. Four white, one red, then darkness. A mechanic beside you keeps a finger on the intercom switch long after the tower says the channel is closed.",
        "A tin mug rolls under the bench when the ferry changes course below you. Nobody moves to catch it. The pilot has taken off one glove and is writing down every pulse by hand.",
      ],
      mystery: [
        "On the noticeboard, the corners of a scholarship photograph have begun to curl. You used to pass it without looking. Tonight a line of pencil beneath one face points toward the archive stairs.",
        "Someone has put a clean saucer beneath a leak in the ceiling. Each drop strikes just after the second hand moves. You stand there listening until you can tell the sound of the water from the footsteps beyond the door.",
      ],
    }[key];
    const clip = {
      palace: "cutscene_palace_lanterns",
      gala: "cutscene_gala_entrance",
    }[key];
    function scene(
      sceneId,
      sceneType,
      index,
      heading,
      beats,
      nextSceneId,
      extra = {},
    ) {
      return {
        sceneId,
        sceneType,
        title: heading,
        beats,
        nextSceneId,
        assetManifest: {
          background: plate(index),
          lighting: ["dawn", "day", "dusk", "night"][index - 1],
          motion: ["pan-slow", "push-in", "parallax-drift", "pan-slow"][
            index - 1
          ],
          portraits: extra.speaker
            ? [cast[extra.speaker === cast[0].id ? 0 : 1].portrait]
            : [],
        },
        ...extra,
      };
    }
    const endings = [
      [
        "testify",
        "Read the evidence aloud",
        "Strategic Alliance",
        "The witness steps forward beside you. Together you put both copies into the public record.",
        "trust",
        "determined",
      ],
      [
        "bargain",
        "Negotiate a private hearing",
        "Bittersweet Compromise",
        "Behind a closed door you win one concession. The original entry stays sealed, and the witness asks who will speak for the others.",
        "respect",
        "conflicted",
      ],
      [
        "leave",
        "Return the evidence and leave",
        "Estranged Outcome",
        "At the far end of the corridor the witness waits for you to turn around. By morning their chair is empty.",
        "suspicion",
        "sorrow",
      ],
      [
        "accuse",
        "Accuse the witness without proof",
        "Exposed Outcome",
        "The inquiry turns toward you. When the clerk asks for a second signature, nobody offers one.",
        "suspicion",
        "guarded",
      ],
    ];
    const aftermath = {
      palace: [
        "By sunrise the gate is unbarred. The seal keeper leaves a second key in your palm.",
        "Six families pass before dawn. Beside the seventh name, the clerk leaves a space that no one will sign.",
        "The guards fold the last petition into the brazier. From across the river a lantern answers, then goes dark.",
        "A master impression arrives from the mint. The fracture predates the envoy, and your allegation enters the archive beside it.",
      ],
      gala: [
        "The gardeners bring their chairs into the ballroom. The curator gives the first toast to the hands that built the glasshouse.",
        "Two extra places appear at the central table. The rest of the crew eat together outside, still dressed for the occasion.",
        "At closing time a tray of untouched desserts goes back through the service door. The curator takes another way home.",
        "Under the lamp, the ledger reveals a different hand. The quartet watches as the host asks you to return your invitation.",
      ],
      harbor: [
        "At first light the ferry docks on the rescue channel. Its captain leaves both crystals with the harbor pilot for the inquiry.",
        "A cargo tug tows half the passengers ashore. The pilot stays at the receiver until another berth becomes available.",
        "The beacon dims below the fog. Next shift, your calls to the pilot go unanswered.",
        "The tower replays its recording. Clearance changed before the pilot arrived, and the inquiry grounds your console.",
      ],
      mystery: [
        "Morning assembly takes place in the archive. The student reads the restored entry aloud, with the prefect standing witness.",
        "The registrar restores the missing mark behind closed doors. The student's name disappears from the charge sheet without an explanation.",
        "At the next bell, a clean square in the dust marks where the student's bag used to sit.",
        "The duplicate register returns from binding. Its date clears the prefect, and your statement must be read aloud at assembly.",
      ],
    }[key];
    const scenes = [
      scene(
        "arrival",
        "narrative",
        1,
        title,
        [opening + "\n\n" + passages[0], passages[1]],
        clip ? "film" : "search",
      ),
    ];
    if (clip) {
      const x = scene(
        "film",
        "video_cutscene",
        2,
        "At the threshold",
        ["Movement at the entrance breaks the silence."],
        "search",
      );
      Object.assign(x.assetManifest, {
        video: asset("video", clip + ".mp4"),
        poster: asset("video", clip + "_poster.webp"),
      });
      x.captions = [
        { at: 0, text: opening },
        { at: 2, text: pressure },
      ];
      scenes.push(x);
    }
    scenes.push(
      scene(
        "search",
        "exploration",
        2,
        "A closer look",
        [discovery],
        "witness",
        { clue },
      ),
      scene(
        "witness",
        "dialogue",
        3,
        "The witness",
        [pressure, "If you take this outside, I will have to answer for it."],
        "hearing",
        { speaker: cast[0].id, emotion: "guarded" },
      ),
    );
    if (key === "gala")
      scenes[scenes.length - 1].wardrobeOptions = [0, 5, 10, 20].map(
        (cost) => ({
          cost,
          id: "gala_outfit_" + (cost ? "tier" + cost : "free"),
        }),
      );
    const witnessScene = scenes[scenes.length - 1];
    if (witnessScene.wardrobeOptions)
      witnessScene.assetManifest.wardrobes =
        witnessScene.wardrobeOptions.flatMap((item) =>
          ["f", "m"].map((g) =>
            asset("wardrobes", item.id + "_" + g + ".webp"),
          ),
        );
    witnessScene.nextSceneId = "counterpart";
    scenes.push(
      scene(
        "counterpart",
        "dialogue",
        2,
        female,
        [
          "Someone will ask where you were standing. Tell them I was here, too.",
        ],
        "passage",
        { speaker: cast[1].id, emotion: "conflicted" },
      ),
      scene("passage", "motion", 3, "On the way", [pressure], "threshold"),
      scene(
        "threshold",
        "transition",
        4,
        "Within earshot",
        [
          "The room falls quiet. You have time for one statement before the record closes.",
        ],
        "hearing",
      ),
    );
    scenes.push(
      scene(
        "hearing",
        "major_decision",
        4,
        "Before the record closes",
        [pressure],
        null,
        {
          choices: endings.map(([id, label, outcome, line, dimension]) => ({
            id,
            label,
            targetSceneId: id,
            effects: {
              flags: [id],
              relationships: {
                [cast[0].id]: { [dimension]: id === "accuse" ? 2 : 1 },
                [cast[1].id]:
                  id === "testify"
                    ? { trust: 2, respect: 1 }
                    : id === "bargain"
                      ? { respect: 1, conflict: 1 }
                      : { conflict: 2 },
              },
            },
            bondOutcome: id === "testify" ? "True Bond" : null,
            outcome,
          })),
        },
      ),
    );
    for (const [id, label, outcome, line, dim, emotion] of endings)
      scenes.push(
        scene(
          id,
          "relationship",
          1 + endings.findIndex((e) => e[0] === id),
          label,
          [line],
          "end_" + id,
          { speaker: cast[0].id, emotion },
        ),
        scene(
          "end_" + id,
          "cinematic_cg",
          4,
          outcome,
          [aftermath[endings.findIndex((e) => e[0] === id)]],
          null,
          { outcome },
        ),
      );
    return {
      id,
      title,
      genre,
      defaultName,
      plannedChapters,
      premise: opening,
      contentNotes: "Public pressure and contested testimony",
      cover: plate(1),
      isSampleDemo: true,
      status: "published",
      cast,
      portraitOptions,
      chapters: [{ chapterId: "ch1", startSceneId: "arrival", scenes }],
    };
  }
  window.DreamlifeData.STORIES.forEach((s) => (s.status = "archived"));
  const packages = briefs.map(build);
  window.DreamlifeData.catalogue = packages;
  window.DreamlifeData.samples = packages.filter((s) => s.isSampleDemo);
  window.DreamlifeData.published = () =>
    packages.filter((s) => s.status === "published");
  window.DreamlifeData.packageById = (id) =>
    packages.find((s) => s.id === id && s.status === "published");
})();
