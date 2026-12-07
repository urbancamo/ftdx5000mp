# Service Manual

## New Asset

I've included the service manual in the assets: [yaesu_ftdx5000_sm.pdf](../../assets/yaesu_ftdx5000_sm.pdf)
All assets should be available as a separate downloadable item.

## Initial Requirements

Include the following specific sections of the service manual in our information repository: 

 - introduction
 - specification
 - alignment (pages 17-44).

The specification may be exactly the same as the section in the user's manual.

The rest of the manual generally consists of four types of information:

 - mechanical diagrams
 - electrical schematics
 - pcb diagrams
 - parts lists

## Parts database

I think it is worth creating a parts database that is keyed on part identifier, part type (diode, resistor, etc), part number, description in a way that can be incorporated into a free text search (for example: what is part Q101?)

## Further Work

I'd be interested on your thoughts for how we would incorporate the rest of the manual into the application.

## Uses for the service manual

These are examples of how the service manual might be used:

1. Fault finding based on a blown component. The user examines their radio, finds a component that visually or 
   electrically looks suspect and then needs to see what type of component it is based on a part identifier, 
   or needs to see where that part is in the schematic.
2. Tracing a signal within a schematic and determining what components might be faulty based on an unexpected
   operational behaviour, then identifying the area on a PCB that contains the component.
3. Following a physical trace on a PCB and determining the connected components (net list walking).
4. General educational material, which combines both schematic and PCB in learning how the transceiver works.

Each of these scenarios could be via interacting with the application, or asking a question, e.g. *show me on the 
schematic where component R001 is*

There will be other use cases, but they are the main three. The key thing that the application could do is to
hyperlink the information about components to their location in both the schematic and PCB, and then be able 
to seamlessly switch between three views: location of component on the PCB, location of the component in the
schematic and the part information for the component.
