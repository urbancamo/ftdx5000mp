# Hyperlinking

To make the reference material more accessible we now to to implement hyperlinking.
So, for example, in the service manual https://ftdx5000mp.vercel.app/library/technical-supplement/alignment-local
there is a sentence:

*Disconnect the RF millivoltmeter from J4001, then re-connect the coaxial cable to J4001.*

within this sentence the part reference J4001 should be a hyperlink. This should allow the user to easily
find the part on a PCB, schematic or parts list. Hovering over the link should bring up a summary of the
information types available, then if clicked open a separate page that contains all the information relating
to that link in one place.

There are various categories of hyperlink we can add, part identifier being one.
Other examples are: 

 - control and switch references (e.g.`(VFO-A)[SELECT]`)
 - connectors (e.g. `morse key connector`)
 - features (e.g. `AGC`, `CW Spotting`)
 - accessories (e.g. `FH-2 remote`)
 - modes (e.g. `FM`, `RTTY`)

there are probably other categories you can identify that would be useful.
