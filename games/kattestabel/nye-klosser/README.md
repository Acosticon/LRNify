# Bestilling: åtte nye katteklosser til Kattestabel

Spillet har ikke lenger speiling. Alle de åtte kattene vi har nå er asymmetriske,
så speilvendt utgave av hver form finnes ikke i spillet. Vi trenger åtte nye katter,
én per speilvendt form.

| Fil som skal leveres | Mal (formen katten skal fylle) | Ruter | Speilvendt utgave av |
|---|---|---|---|
| `cat-L-s.png`       | `mal-L-s.png`       | 5 | `cat-L.png` |
| `cat-trapp-s.png`   | `mal-trapp-s.png`   | 5 | `cat-trapp.png` |
| `cat-F-s.png`       | `mal-F-s.png`       | 5 | `cat-F.png` |
| `cat-Y-s.png`       | `mal-Y-s.png`       | 5 | `cat-Y.png` |
| `cat-romskip-s.png` | `mal-romskip-s.png` | 6 | `cat-romskip.png` |
| `cat-blob-s.png`    | `mal-blob-s.png`    | 6 | `cat-blob.png` |
| `cat-pil2-s.png`    | `mal-pil2-s.png`    | 6 | `cat-pil2.png` |
| `cat-T-s.png`       | `mal-T-s.png`       | 6 | `cat-T.png` |

## Krav til hvert bilde

1. **Kvadratisk PNG med gjennomsiktig bakgrunn**, helst 820 × 820 px (som de
   eksisterende) eller større.
2. **Katten skal fylle nøyaktig de oransje rutene i malen**, i samme plassering og
   størrelse. Legg gjerne malen som eget lag og tegn oppå. Bildets kant
   tilsvarer malens kant. Den lengste siden av formen går fra kant til kant, og
   formen står midt i bildet.
3. **Vend formen nøyaktig som i malen.** Ikke roter den. Spillet roterer selv.
4. **Ører og halespiss kan stikke litt utenfor rutene**, slik som i de
   eksisterende kattene, men ikke mer enn omtrent en halv rute.
5. **Samme stil som de eksisterende kattene:** søt tegneseriestil, myk pels,
   tykk mørkebrun kontur (#3b2418), store blanke øyne, rosa potetrøder.
6. **Lag gjerne andre pelsfarger eller mønstre** enn originalen til samme form,
   for eksempel grå, svart-hvit, calico eller rødstripet. Da blir det lettere å
   skille de nye kattene fra de gamle i spillet. Hodet skal helst sitte i den
   delen av formen som peker oppover når klossen står slik malen viser.

## Ferdig tekst til bildegenerator (engelsk fungerer best)

Last opp malen (`mal-…-s.png`) og gjerne én eksisterende katt som stilreferanse, og bruk:

> Cute cartoon cat whose body exactly fills the orange block shape in the
> attached template — same position, size and orientation, do not rotate or
> mirror it. Each orange square is one block; the cat's body, legs and head must
> cover all squares and nothing else (ears and tail tip may stick out slightly).
> Style: like the attached reference cat — soft fluffy fur, thick dark brown
> outline, big shiny eyes, pink cheeks, pink paw pads, friendly smile, sticker
> look. Fur: [GRÅ STRIPETE / SVART-HVIT / CALICO / RØDSTRIPET / KREMHVIT].
> Square image, transparent background, no grid, no text, no shadow.

Mange generatorer klarer ikke formen helt på første forsøk. Sjekk resultatet ved å
legge det oppå malen. Hvis generatoren ikke kan lage gjennomsiktig bakgrunn, ber du
om hvit bakgrunn og fjerner den etterpå.

## Når bildene er klare

Legg dem i `games/kattestabel/` (samme mappe som de andre `cat-*.png`) og si fra.
Da legges en linje til i `SHAPES` i `index.html` for hver ny katt. Rutene står
under, med y oppover og rad 0 nederst:

```js
'L-s':       { cells:[[0,0],[1,0],[1,1],[1,2],[1,3]],         color:'#…' },
'trapp-s':   { cells:[[0,1],[0,2],[0,3],[1,0],[1,1]],         color:'#…' },
'F-s':       { cells:[[0,2],[1,0],[1,1],[1,2],[2,1]],         color:'#…' },
'Y-s':       { cells:[[0,1],[1,0],[1,1],[1,2],[1,3]],         color:'#…' },
'romskip-s': { cells:[[0,2],[1,0],[1,1],[1,2],[1,3],[2,0]],   color:'#…' },
'blob-s':    { cells:[[0,1],[0,2],[1,0],[1,1],[2,0],[2,1]],   color:'#…' },
'pil2-s':    { cells:[[0,2],[1,0],[1,1],[1,2],[2,1],[3,1]],   color:'#…' },
'T-s':       { cells:[[0,0],[0,2],[1,0],[1,1],[1,2],[2,2]],   color:'#…' },
```

For helt nye former senere gjelder de samme kravene. Tegn en mal på et
kvadratisk rutenett der formens lengste side går fra kant til kant og formen
står midt i bildet.
