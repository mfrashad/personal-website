export interface Person {
    /** URL of their page: /people/<slug> */
    slug: string;
    name: string;
    /** How we worked together, e.g. "Founding engineer at Cleve". */
    role: string;
    /** One or two sentences, shown at the top of their page. */
    note: string;
    /** The full recommendation, one string per paragraph. */
    recommendation: string[];
    links: { label: string; url: string }[];
}

/** Shown on /people. Ask each person before adding them. */
export const people: Person[] = [
    {
        slug: "faw",
        name: "Faw",
        role: "Founding engineer at Cleve",
        note: "A great engineer who is just as good at teaching. Ask him anything about AI agents.",
        recommendation: [
            "I had the pleasure of working with Faw for a year at Cleve, where he was our founding engineer. He impressed me before he even joined: as part of his application, he sent us a review of a security vulnerability he had found in our product.",
            "Faw led the rebuild of our web app and built most of the AI search, memory and agent infrastructure behind a product with over 40,000 users. Much of that field was new to him, but he learned quickly and tested his work carefully. He also raised our engineering standards, from introducing AI code review to constantly improving how we worked as a team.",
            "What makes Faw rare is that he is both an excellent engineer and an excellent communicator. He is patient and generous with his knowledge, and he helped my non-technical co-founders become much more confident building the product themselves. He needed very little oversight, often suggested improvements before anyone asked, and was never afraid to respectfully challenge my ideas.",
            "He was one of the best hires we made, and the person I'd go to first with a question about the latest in AI. I'd gladly work with him again, and I highly recommend him to any team.",
        ],
        links: [{ label: "faw.dev", url: "https://www.faw.dev" }, { label: "LinkedIn", url: "https://www.linkedin.com/in/mfak" }],
    },
    {
        slug: "janelle-tan",
        name: "Janelle Tan",
        role: "Product engineer intern at Cleve",
        note: "Some of the best design taste I've come across, and she can build what she designs.",
        recommendation: [
            "Janelle has some of the best design taste I've come across. I first noticed her at an AWS hackathon, where the learning app she was making, mascot and all, immediately stood out. Then I saw her portfolio, which was beautifully polished, and I knew I wanted her on our team.",
            "At Cleve, Janelle made our product feel more polished, more playful and more human. She helped design our onboarding, built features directly into the product, and turned our mascot into stickers that people loved so much that demand went well past our first batch. When she wanted to bring the mascot to life, she simply learned animation and did it.",
            "She is also a joy to work with. She is proactive, needs very little management, and interviewed students about our product on her own initiative. She likes to help, always volunteers herself for our community events, and even helped manage the other volunteers.",
            "AI has made it easier for anyone to build, which makes taste like Janelle's even more valuable. Any team would be lucky to have her, and I can't wait to see what she does next.",
        ],
        links: [{ label: "janelleis.online", url: "https://janelleis.online" }, { label: "GitHub", url: "https://github.com/nokzon" }],
    },
    {
        slug: "ashvin-praveen",
        name: "Ashvin Praveen",
        role: "Co-founder at Cleve",
        note: "One of the most helpful people I know, a brilliant speaker, and someone who brings people together.",
        recommendation: [
            "Ashvin and I have been building Cleve together for almost three years, and he is one of the kindest and most generous people I know.",
            "He is also one of the best networkers I have met, because he genuinely cares about people. He is always happy to make an introduction or lend a hand, and he replies faster than almost anyone I work with. Almost everyone who knows him knows him as the person who is happy to help.",
            "Ashvin is a wonderful speaker too. When I started working on my own public speaking, he was the example I looked up to. He knew that, and he kept finding opportunities for me to speak, present and judge. That is typical of him: he wants the people around him to grow as well.",
            "He is just as ambitious about his own growth. He came from a non-technical background, learned to build with AI, and now ships features across our whole product, with a great eye for design.",
            "Any team or community would be lucky to have Ashvin. I'm grateful to have him as a co-founder.",
        ],
        links: [{ label: "LinkedIn", url: "https://www.linkedin.com/in/ashvinpraveen" }],
    },
    {
        slug: "lizzie-tan",
        name: "Lizzie Tan",
        role: "Co-founder at Cleve",
        note: "Give her something new and she'll get good at it. She writes, designs, makes videos, rebuilt our homepage, and picked up our finances along the way.",
        recommendation: [
            "Lizzie and I have been building Cleve together for almost three years. If you give her something new, she will figure it out, and before long she will be good at it.",
            "Her range is hard to describe in one job title. She writes our blog, emails and newsletters, and she has become really good at making videos. She has great design taste, and although she doesn't come from a technical background, she learned to build with AI and rebuilt our latest homepage herself. She even took on our finances without having done it before.",
            "She also stays close to the people who use our product. She talks to them, listens carefully, and comes back with a clear picture of what we should improve.",
            "Lizzie is the kind of co-founder every startup needs: she sees what has to be done, learns how to do it, and does it well. I'm lucky to build with her, and I highly recommend her.",
        ],
        links: [{ label: "lizzietan.com", url: "https://www.lizzietan.com" }],
    },
];
