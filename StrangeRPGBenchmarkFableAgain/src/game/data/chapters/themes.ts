// Tile legends shared by maps of the same place. A map adds its own entries after the theme.

export const SETTLE =
  '#:rock,3,2,s ,:grass,27,11 .:floor,25,7 ::path,7,20 R:roof,5,4,s H:hwall,20,6,s W:window,20,12,s D:door,7,8,s ' +
  'T:tether,9,7,s P:post,7,20,s S:seat,2,3,s O:well,2,12,s |:rope,9,20 -:ropeh,9,20 +:rope,9,20 C:counter,7,20,s ' +
  'V:oven,2,6,s F:flower,10,18 E:edge,7,3,s U:metal,2,9 B:barrel,7,9,s X:crate,7,20,s J:door,7,8 ' +
  'L:laundry,1,12,s N:shrine,2,8,s Q:sack,20,7,s Y:fence,7,20,s A:anchor,2,9,s';

export const INSIDE =
  'H:hwall,20,6,s .:plank,25,7 M:bed,20,19,s A:table,7,20,s Q:pot,2,6,s X:crate,7,20,s B:barrel,7,9,s D:door,7,8 ' +
  'W:window,20,12,s K:shelf,7,9,s m:mirror,2,23,s c:candle,1,8,s r:rug,5,19';

export const CAVE =
  '#:rock,3,2,s .:floor,28,13 ,:rough,28,3 L:lamp,2,8,s o:floor,28,13,/stone1 8:floor,28,13,/stone2 @:floor,28,13,/stone3 ' +
  '_:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 !:plate,2,8,/latch11 ' +
  '%:plank,7,20,/thin0 ~:gap,13,3,s I:pipev,2,13,s Y:machine,3,13,s |:rope,9,20 U:metal,2,9 `:pan,9,8';

export const KNOT =
  '#:net,9,7,s .:plank,7,9 ,:floor,26,9 T:tether,9,7,s H:hwall,20,9,s R:roof,13,12,s W:window,20,12,s D:door,7,8,s ' +
  'N:hammock,9,20,s P:post,7,20,s |:rope,9,20 -:ropeh,9,20 C:counter,7,20,s B:barrel,7,9,s X:crate,7,20,s ' +
  'G:cage,2,9,s U:metal,2,9 E:edge,7,3,s K:kite,6,1,s L:lamp,2,8,s Y:notice,1,7,s S:scale,2,9,s O:laundry,1,12,s Q:stool,7,20,s';

export const FRAY =
  '#:net,9,7,s .:plank,7,9 ,:floor,26,9 T:tether,9,7,s |:rope,9,20 -:ropeh,9,20 P:post,7,20,s X:crate,7,20,s ' +
  'o:plank,7,9,/stone1 8:plank,7,9,/stone2 _:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 ' +
  '!:plate,2,8,/latch11 %:ropeh,9,20,/thin0 $:rope,9,20,/thin1 ~:gap,3,2,s L:lamp,2,8,s U:metal,2,9 G:cage,2,9,s `:pan,9,8';

export const DRIFT =
  '#:cloudwall,2,1,s .:cloud,3,2 ,:plank,7,20 R:roof,5,4 H:hwall,20,6,s W:window,20,12,s D:door,7,8,s ' +
  '^:windu,12,1,/wind2 v:windd,12,1,/wind2 <:windl,12,1,/wind2 >:windr,12,1,/wind2 |:rope,9,20 -:ropeh,9,20 ' +
  'o:cloud,3,2,/stone1 8:cloud,3,2,/stone2 _:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 ' +
  'P:post,7,20,s Q:pot,2,6,s A:table,7,20,s M:bed,20,19,s X:crate,7,20,s B:barrel,7,9,s K:kite,6,1,s T:tether,9,7,s ' +
  'C:counter,7,20,s V:oven,2,6,s L:lamp,2,8,s Y:chimney,5,4,s %:ropeh,9,20,/thin0 *:crate,2,7,s/pile2 ' +
  'l:laundry,1,12,s j:buoy,6,1,s z:urn,2,7,s i:candle,1,8,s `:pan,9,8';

export const HOUSE =
  '#:hwall,2,17,s .:tile,3,17 ,:floor,24,3 K:shelf,7,9,s Z:desk,7,1,s A:table,7,20,s L:lamp,2,8,s M:bed,1,15,s ' +
  'D:door,7,8,s W:window,2,12,s S:statue,2,3,s C:counter,3,1,s B:bell,9,8,s G:cage,2,9,s T:tether,9,7,s ' +
  'o:tile,3,17,/stone1 8:tile,3,17,/stone2 _:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 ' +
  '!:plate,2,8,/latch11 $:terminal,2,8,s/loan13 &:terminal,2,6,s/loan22 %:plank,7,20,/thin0 ~:gap,17,3,s U:metal,2,9 Q:pot,2,6,s ' +
  'i:clock,9,8,s y:mirror,9,23,s l:notice,1,7,s j:stool,7,20,s q:crack,2,17,s z:bones,3,1,s `:pan,9,8';

export const LENDER =
  '#:machine,3,21,s .:metal,3,21 ,:floor,24,21 I:pipev,2,13,s -:pipe,2,13,s K:vault,2,8,s S:statue,2,3,s L:lamp,2,12,s ' +
  'Y:terminal,21,12,s T:tether,9,7,s o:metal,3,21,/stone1 8:metal,3,21,/stone2 @:metal,3,21,/stone3 ' +
  '_:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 !:plate,2,8,/latch11 ' +
  '^:windu,16,1,/wind2 v:windd,16,1,/wind2 <:windl,16,1,/wind2 >:windr,16,1,/wind2 %:rail,2,21,/thin1 ~:gap,17,3,s ' +
  'F:flower,10,18 G:grass,11,10 B:bead,8,1,s U:metal,2,9 Z:desk,7,1,s *:shelf,2,13,s/pile2 ' +
  'M:mural,3,12,s C:cog,2,13,s V:vent,2,21,s Q:crack,3,21,s 1:plate,2,8,/plate17 2:plate,2,6,/plate28 3:plate,2,12,/plate39 `:pan,9,8';

/** The far side of the Lender. Everything on it is a dark solid copy of something that was called. */
export const HEAP =
  '#:rock,24,3,s .:floor,24,3 ,:rough,24,21 L:lamp,2,8,s I:pipev,9,26,s -:pipe,9,26,s ~:gap,24,30,s ' +
  'o:floor,24,3,/stone1 8:floor,24,3,/stone2 @:floor,24,3,/stone3 5:floor,24,3,/stone5 9:floor,24,3,/stone8 ' +
  '1:floor,24,3,/crate1 2:floor,24,3,/crate2 3:floor,24,3,/crate3 f:floor,24,3,/float ' +
  '_:plate,2,8,/plate11 =:gate,2,9,s/gate1 ;:plate,2,6,/plate22 +:gate,2,6,s/gate2 !:plate,2,8,/latch11 ' +
  'w:pan,9,8,/pan3 G:gate,2,12,s/gate3 %:plank,3,24,/thin0 $:plank,3,24,/thin1 ' +
  '^:windu,21,24,/wind2 v:windd,21,24,/wind2 <:windl,21,24,/wind2 >:windr,21,24,/wind2 ' +
  'P:post,9,8,s F:statue,9,26,s Y:urn,9,8,s K:shelf,3,24,s Z:desk,9,26,s T:terminal,9,8,s/loan13 U:terminal,9,8,s/loan22 N:bones,3,24,s M:mural,3,9,s X:crate,3,24,s `:pan,9,8';

/** The Settlement: Settle's own tiles, dark, with stones lying about that weigh 8, 5, 3, 2, and 1. */
export const HEAPTOWN =
  '#:rock,24,3,s ,:rough,24,3 .:floor,24,3 ::path,3,24 R:roof,24,3,s H:hwall,3,24,s W:window,3,24,s D:door,24,3,s ' +
  'P:post,3,24,s S:seat,3,24,s O:well,3,24,s |:rope,3,24 -:ropeh,3,24 +:rope,3,24 C:counter,3,24,s V:oven,3,24,s ' +
  'E:edge,3,24,s J:door,24,3 L:lamp,2,8,s N:shrine,3,24,s Q:pot,3,24,s M:bell,3,24,s ' +
  '9:rough,24,3,/stone8 5:rough,24,3,/stone5 @:rough,24,3,/stone3 8:rough,24,3,/stone2 0:rough,24,3,/stone1 f:rough,24,3,/float';

export const FALL =
  '#:cloudwall,2,1,s .:cloud,3,2 ,:plank,7,20 ~:streak,2,1,s R:roof,5,4,s H:hwall,20,6,s D:door,7,8,s |:rope,9,20 ' +
  '-:ropeh,9,20 X:crate,7,20,s Z:desk,7,1,s K:shelf,7,9,s B:bell,9,8,s L:lamp,2,8,s T:tether,9,7,s P:post,7,20,s ' +
  '^:windu,12,1,/wind2 v:windd,12,1,/wind2 <:windl,12,1,/wind2 >:windr,12,1,/wind2 N:net,9,7,s i:clock,9,8,s y:mirror,9,23,s';
