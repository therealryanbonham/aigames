// Lessons shown in the Explorer. Read them from top to bottom.
// Comments are written for about a 4th grade reading level.
const EXAMPLES = [
{ name: '01-hello-turtle.logo', code: `; LESSON 1: Meet the turtle
; ---------------------------------------------------------
; A line that starts with a semicolon is a comment.
; It is a note for people. The computer skips it.
;
; The turtle is the little green shape on the canvas.
; You tell it what to do. When it walks with its pen down,
; it draws a line.
;
; Click the green Run button to try it.
; (You can also press Ctrl+Enter, or Cmd+Enter on a Mac.)

cs              ; "cs" clears the screen. The turtle goes to the middle.
fd 100          ; "fd" means forward. The turtle walks 100 steps.
rt 90           ; "rt" means right. The turtle turns 90 degrees.
fd 100          ; Walk again.
rt 90
fd 100

; YOUR TURN:
;  * Add one more "rt 90" and one more "fd 100". You get a square!
;  * Change 100 to 50. What happens?
;  * "lt" turns left. "bk" walks backward.
;  * You can type one command at a time in the box at the
;    bottom of the screen. Try:  fd 30
` },

{ name: '02-repeat.logo', code: `; LESSON 2: Do it again and again
; ---------------------------------------------------------
; Writing the same thing over and over is boring.
; The "repeat" command does it for you.
;
;     repeat <how many times> [ <what to do> ]
;
; The square brackets [ ] hold the things to repeat.

cs

; To draw a square, walk and turn 4 times.
repeat 4 [fd 80 rt 90]

; Now move without drawing.
pu              ; "pu" means pen up. The pen lifts off the page.
setxy 40 40     ; Jump to x = 40 and y = 40. The middle is 0, 0.
pd              ; "pd" means pen down. The pen touches the page again.

; A triangle turns 120 degrees, 3 times.
; Tip: all the turns in a closed shape add up to 360.
repeat 3 [fd 80 rt 120]

; YOUR TURN:
;  * A hexagon has 6 sides. How much should it turn?
;    Hint: 360 divided by 6.
;  * Try this:  repeat 36 [fd 5 rt 10]   What shape do you get?
;  * Put one repeat inside another:
;      repeat 8 [repeat 4 [fd 40 rt 90] rt 45]
` },

{ name: '03-color-and-pen.logo', code: `; LESSON 3: Colors and pens
; ---------------------------------------------------------
; These commands change how the turtle draws:
;
;   setpc <color>      picks the pen color
;   setpensize <n>     picks how thick the line is
;   setbg <color>      picks the background color
;
; You can name a color with a quote mark and a word, like "red.
; You can also use a number from 0 to 15.
; Or you can use a list of three numbers from 0 to 99.
; They mean [red green blue]. Or use a hex code like "#ff8800.
; The quote mark tells Logo "this is a word, not a command."

cs
setpensize 4

setpc "red
repeat 4 [fd 60 rt 90]

setpc "#33ccff        ; a color made with a hex code
rt 45
repeat 4 [fd 60 rt 90]

setpc [99 60 0]       ; orange, made from a list of numbers
rt 45
repeat 4 [fd 60 rt 90]

; "repcount" tells you which repeat you are on: 1, 2, 3...
; If you use it as the color number, each line gets a new color.
setpensize 2
repeat 15 [setpc repcount fd 120 bk 120 rt 24]

; YOUR TURN:
;  * Add  setbg "black  at the top. Then change the pen colors.
;  * Try  setpc random 16  to pick a surprise color.
` },

{ name: '04-procedures.logo', code: `; LESSON 4: Make your own commands
; ---------------------------------------------------------
; You can teach the turtle new words.
; A new command you make is called a procedure.
;
;     to <name> <inputs>
;       ...what to do...
;     end
;
; An input starts with a colon, like :size.
; It is a number you give the command when you use it.
;
; Your new commands show up in the sidebar, under MY COMMANDS.
; Click one to jump to it.

to square :size
  repeat 4 [fd :size rt 90]
end

to triangle :size
  repeat 3 [fd :size rt 120]
end

; A command can use other commands you made.
to house :size
  square :size
  fd :size           ; walk up to the top corner of the square
  rt 30              ; turn so the roof sits on top
  triangle :size
  lt 30
  bk :size           ; walk back to where we started
end

cs
pu setxy -120 -80 pd
house 60             ; a small house

pu setxy 20 -80 pd
house 100            ; a big house

; YOUR TURN:
;  * Make a "door" command. Use it inside "house".
;  * After you run this, type  square 30  in the box at the bottom.
;    Your new commands stay until you reload the page.
` },

{ name: '05-variables-and-math.logo', code: `; LESSON 5: Boxes for numbers, math, and choices
; ---------------------------------------------------------
; A variable is a box with a name. It holds a value.
;
;   make "size 40    puts 40 in a box named size.
;   :size            looks inside the box. (This one has a colon.)
;
; Logo can do math with + - * and /.
; Put a space on each side of the sign. Write 5 - 3, not 5-3.

to burst :rays :length
  repeat :rays [
    fd :length
    bk :length
    rt 360 / :rays        ; turn the same amount each time
  ]
end

cs
make "size 40             ; put 40 in the box
burst 12 :size            ; use the box

make "size :size * 2      ; take the old number and double it
setpc "orange
burst 12 :size

; Choices:
;   if <test> [ do this ]
;   ifelse <test> [ do this if true ] [ do this if not true ]
; You can test with  =  <  >  and  <>  (<> means "is not equal to").

setpc "white
repeat 20 [
  ; "random 10" picks a number from 0 to 9
  ifelse (random 10) < 5 [lt random 90] [rt random 90]
  fd 15
]

; YOUR TURN:
;  * Change 12 to 5 or 40.
;  * Show a number in the terminal:  print :size
;  * Try math in the terminal:  print 2 + 3 * 4
` },

{ name: '06-loops-and-for.logo', code: `; LESSON 6: Counting with "for"
; ---------------------------------------------------------
; The "for" command counts for you.
;
;     for [ <name> <start> <end> <step> ] [ what to do ]
;
; Inside the brackets, :name is the number you are on now.
; Below, :i counts 10, 20, 30, and so on up to 100.
; Each square is bigger than the last one.

cs
setpensize 2

for [i 10 100 10] [
  setpc :i / 10          ; a new color each time
  repeat 4 [fd :i rt 90]
  rt 10                  ; twist a little before the next square
]

; "while" keeps going as long as the test is true.
pu setxy -150 -150 pd
make "n 5
while [:n < 60] [
  fd :n
  rt 90
  make "n :n + 5         ; add 5 each time so it stops someday
]

; YOUR TURN:
;  * Change the last 10 in the "for" line to 5. You get more squares.
;  * Write words on the canvas:  label "Hello
` },

{ name: '07-recursion-spiral.logo', code: `; LESSON 7: A command that uses itself
; ---------------------------------------------------------
; A command can call itself. Programmers call this recursion.
; It is like standing between two mirrors.
; You must tell it when to stop. If you forget,
; it will never end. If that happens, click the Stop button.
;
; Each time, the line gets a little longer.
; So the path curls outward in a spiral.

to spiral :size :angle
  if :size > 300 [stop]     ; the stop rule: quit when it gets too big
  setpc :size / 2 + 20      ; the color changes as it grows
  fd :size
  rt :angle
  spiral :size + 3 :angle   ; use myself again, a little bigger
end

cs
pu setxy -100 -100 pd
spiral 5 91

; YOUR TURN:
;  * Change 91 to 90, 120, 144, or 89.
;    A tiny change can make a very different picture.
;  * Change "+ 3" to "+ 1" or "+ 6".
` },

{ name: '08-flower.logo', code: `; PROJECT: Flower
; ---------------------------------------------------------
; Let's use what you learned: repeat, your own commands, and color.

; A curve is made of many tiny steps and tiny turns.
to curve
  repeat 30 [fd 4 rt 3]
end

; A petal is two curves joined by sharp turns.
to petal
  repeat 2 [curve rt 90]
end

; Draw many petals around the middle.
; Each petal gets a random color.
to flower :petals
  repeat :petals [
    setpc (random 15) + 1
    petal
    rt 360 / :petals
  ]
end

cs ht                      ; "ht" hides the turtle so you see only the flower
setpensize 2
flower 18

; YOUR TURN:
;  * Try  flower 6  for fewer petals.
;  * "st" shows the turtle again.
` },

{ name: '09-tree.logo', code: `; PROJECT: A tree made of trees
; ---------------------------------------------------------
; A tree has a trunk. At the top are two smaller trees.
; Each smaller tree also has a trunk and two even smaller trees.
; Here is the plan:
;
;     1. Draw the trunk.
;     2. Turn left and draw a smaller tree.
;     3. Turn right and draw another smaller tree.
;     4. Walk back to where you began.
;
; The trees keep getting smaller. When one is tiny, stop.

to tree :size
  if :size < 5 [stop]                 ; too small? Stop here.
  setpensize :size / 10               ; thick trunk, thin twigs
  setpc ifelse :size < 20 [10] [6]    ; green leaves, brown wood
  fd :size                            ; draw the trunk
  lt 25 tree :size * 0.7              ; left branch
  rt 50 tree :size * 0.7              ; right branch
  lt 25                               ; face the way we started
  pu bk :size pd                      ; walk back down without drawing
end

cs ht
pu setxy 0 -250 pd
tree 120

; YOUR TURN:
;  * Change the turns 25 and 50. Keep the second one double the first.
;  * Change 0.7 to 0.8 for a fuller tree.
` },

{ name: '10-koch-snowflake.logo', code: `; PROJECT: Snowflake
; ---------------------------------------------------------
; Take a straight line. Put a pointy bump in the middle.
; Now put a bump on each of the new lines.
; Keep going! This makes a snowflake.
;
; :depth tells how many times to add bumps.
; At depth 0, the line stays plain.

to koch :len :depth
  if :depth = 0 [fd :len stop]
  koch :len / 3 :depth - 1
  lt 60 koch :len / 3 :depth - 1
  rt 120 koch :len / 3 :depth - 1
  lt 60 koch :len / 3 :depth - 1
end

cs ht
setpc "cyan
pu setxy -150 80 pd
repeat 3 [koch 300 4 rt 120]     ; 3 sides make a snowflake

; YOUR TURN:
;  * Change the 4 after 300 to 1, 2, or 3. See what changes.
;    Numbers over 5 are slow.
;  * Try  repeat 4 [koch 200 3 rt 90]  for a square snowflake.
` },

{ name: '11-rainbow-star.logo', code: `; PROJECT: Rainbow star burst
; ---------------------------------------------------------
; Each time, the turtle draws one star arm.
; Then it goes home and turns a tiny bit.
; The color and length change every time.

cs ht
setpensize 2
repeat 120 [
  setpc repcount          ; a new color each time
  fd repcount * 2         ; a longer line each time
  rt 144                  ; 144 degrees makes a 5-point star
  pu home pd              ; go back to the middle
  rt 3                    ; turn a little before the next arm
]

; YOUR TURN:
;  * Change 144 to 150, 160, or 100.
;  * Change 120 to 60 to make fewer arms.
` }
];
