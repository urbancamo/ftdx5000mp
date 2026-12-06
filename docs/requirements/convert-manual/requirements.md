## Main Requirements

The FTDX5000MP is a HF transceiver created by Yaesu. The manual is here: [FTDX5000_OM_ENG_EH036H207.pdf](../../assets/FTDX5000_OM_ENG_EH036H207.pdf)

The purpose of this project is:

1. Convert the manual to an online, markdown based version.
2. Create a vector database containing the information contained within the manual.
3. Create an online application that allows the markdown manual to be viewed searched via an LLM and vector database.
4. Augment the manual with additional information available online to create a definitive resource. In all situations
   the source of information must be referenced, and ideally hyperlinked.

Using these features we are aiming on making this the definitive manual. We will be looking to also pull in additional
information from sources such as groups.io so that questions can be asked about operating the rig, features,
connectivity, accessories, etc.

Plan this work. We will use Claude as the search engine. We need to decide whether to implement this as a 
Convex & Vercel application, or a node application hosted on https://m5tea.uk which is served from a linux box 
on my home network.

## Additional Requirements and Clarifications

1. Markdown is just an example format, we may want to make this fully HTML based.
2. We will create a scheduled agent that scrapes information from groups.io and other sources. This makes the application
   live and up-to-date.
3. All data we use will be attributed to the original author.

