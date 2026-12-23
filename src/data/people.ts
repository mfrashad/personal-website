export interface Person {
    /** URL of their page: /people/<slug> */
    slug: string;
    name: string;
    /** How we worked together, e.g. "Founding engineer at Cleve". */
    role: string;
    /** The full recommendation, one string per paragraph. */
    recommendation: string[];
    links: { label: string; url: string }[];
    /** Set when I was their direct manager; shown under my name. */
    managed?: boolean;
}

/** Shown on /people. Ask each person before adding them. */
export const people: Person[] = [
    {
        slug: "faw",
        name: "Faw",
        role: "Founding engineer at Cleve",
        managed: true,
        recommendation: [
            "I had the pleasure of working with Faw for a year at Cleve, where he was our founding engineer. He impressed me before he even joined: as part of his application, he sent us a review of a security vulnerability he had found in our product.",
            "Faw led the rebuild of our web app and built most of the AI search, memory and agent infrastructure behind a product with over 40,000 users. Some of that work was new to him, and he learned it remarkably quickly. He also cares deeply about code quality. He constantly refactored our codebase to keep it clean as it grew, wrote tests for the features we relied on, and introduced AI code review.",
            "What makes Faw rare is that he is both an excellent engineer and an excellent communicator. He is patient and generous with his knowledge, and he helped my non-technical co-founders become much more confident building the product themselves. He is ambitious and has high agency: he needed very little oversight, often suggested improvements before anyone asked, and was never afraid to respectfully challenge my ideas.",
            "Faw is also deeply curious and always learning, which is why he is always up to date with the latest tech. He is the person I'd go to first with a question about AI. That curiosity goes well beyond his job. While he was at Cleve, I watched him go from joining hackathons to organising them and building a developer community in Malaysia. He also cares a lot about AI safety, and builds his own projects to test how safely AI agents behave.",
            "Faw is someone who raises the bar for everyone around him. He was one of the best hires we made. I'd gladly work with him again, and I highly recommend him to any team.",
        ],
        links: [{ label: "faw.dev", url: "https://www.faw.dev" }, { label: "LinkedIn", url: "https://www.linkedin.com/in/mfak" }],
    },
    {
        slug: "janelle-tan",
        name: "Janelle Tan",
        role: "Design engineer intern at Cleve",
        managed: true,
        recommendation: [
            "Janelle has some of the best design taste I've come across. I first noticed her at a hackathon, where she was building an app with its own mascot, and the design immediately stood out. Then I saw her portfolio, which was beautifully polished, and I knew I wanted her on our team.",
            "At Cleve, Janelle made our product feel more polished, more playful and more human. In her first days with us, she put together detailed notes on bugs, UX issues and ideas for the product. She then went beyond design and built many of the improvements herself. She redesigned our sidebar, helped design our onboarding, and worked on our templates, resources and design system. She also put a lot of care into our text editor. She shaped how images work in it, built the navigation panel for long documents, and fixed a bunch of bugs to make writing in Cleve feel as intuitive as it does in Notion.",
            "She gave Cleve a lot of its personality too. She illustrated a whole set of faces for our mascot and turned them into stickers, which people loved so much that demand went well past our first batch. When she wanted to bring the mascot to life, she simply learned animation and did it.",
            "She is also a joy to work with. She has high agency, needs very little management, and interviewed students about our product on her own initiative. She likes to help, always volunteers herself for our community events, and even helped manage the other volunteers.",
            "AI has made it easier for anyone to build, which makes taste like Janelle's even more valuable. I highly recommend her to any team that cares about how its product looks and feels.",
        ],
        links: [{ label: "janelleis.online", url: "https://janelleis.online" }, { label: "GitHub", url: "https://github.com/nokzon" }],
    },
    {
        slug: "ashvin-praveen",
        name: "Ashvin Praveen",
        role: "Co-founder at Cleve",
        recommendation: [
            "Ashvin and I have been building Cleve together for almost three years, and he is one of the kindest and most generous people I know.",
            "He is also one of the best networkers I have met, because he genuinely cares about people. He is always happy to make an introduction or lend a hand, and he replies faster than almost anyone I work with. Almost everyone who knows him knows him as the person who is happy to help.",
            "Ashvin is a wonderful speaker too. When I started working on my own public speaking, he was the example I looked up to. He knew that, and he kept finding opportunities for me to speak, present and judge. That is typical of him: he wants the people around him to grow as well.",
            "He is also ambitious and has high agency. He came from a non-technical background, learned to build with AI, and now ships features across our whole product, with a great eye for design.",
            "I recommend Ashvin to anyone looking for a partner, a speaker, or someone who brings people together.",
        ],
        links: [{ label: "LinkedIn", url: "https://www.linkedin.com/in/ashvinpraveen" }],
    },
    {
        slug: "lizzie-tan",
        name: "Lizzie Tan",
        role: "Co-founder at Cleve",
        recommendation: [
            "Lizzie and I have been building Cleve together for almost three years. If you give her something new, she will figure it out, and before long she will be good at it.",
            "Her range is hard to describe in one job title. She writes our blog, emails and newsletters, and she has become really good at making videos. She has great design taste, and although she doesn't come from a technical background, she learned to build with AI and rebuilt our latest homepage herself. She even took on our finances without having done it before.",
            "She also stays close to the people who use our product. She talks to them, listens carefully, and comes back with a clear picture of what we should improve.",
            "What I value most in Lizzie as a co-founder is that she sees what has to be done, learns how to do it, and does it well.",
        ],
        links: [{ label: "lizzietan.com", url: "https://www.lizzietan.com" }],
    },
];
