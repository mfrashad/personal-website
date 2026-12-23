// Claims made in my bios, with the context behind each one and where to check it.
//
// Two places read this file:
// - The bio on the homepage (MinimalBioSlider): any phrase matching `patterns` gets a hover card
//   with `tooltip`, at every bio length. Add a pattern here and every bio picks it up.
// - /verify (the due-diligence page): one section per claim with the full story and the proof.
//
// Text fields support **bold** and [label](href).
// Only write what can be backed up. Last checked against the evidence: 17 Dec 2026.

export type ProofStrength = 'public' | 'partial' | 'word';

export interface ProofLink {
    label: string;
    href: string;
    note?: string;
}

export type ClaimGroup = 'milestones' | 'work' | 'hobbies' | 'background';

export interface Claim {
    id: string; // anchor on /verify
    group: ClaimGroup;
    age?: number;
    title: string;
    // Regex sources (matched case-insensitively) for the phrases in the bios that get the hover card.
    patterns: string[];
    // Bio links whose href is one of these get the card on their whole link text (e.g. [dive](/diving)).
    // Used for short words like "read" or "write" that a text pattern would match by accident.
    links?: string[];
    tooltip: string;
    image?: { src: string; alt: string; caption?: string };
    strength: ProofStrength;
    story: string[];
    proof: ProofLink[];
    // fit: 'contain' shows the whole image (for wide screenshots of text) instead of a cropped 4:3 thumbnail.
    gallery?: { src: string; caption: string; fit?: 'contain' }[];
    onRequest?: string[];
    // Explains something a checker might trip over (a different age in the press, a date gap).
    note?: string;
    // A link to the full list behind a count (every talk, every hackathon), shown in the hover card.
    more?: ProofLink;
}

export const PROOF_STRENGTH: Record<ProofStrength, { label: string; hint: string }> = {
    public: { label: 'Public proof', hint: 'You can check this yourself from the links below.' },
    partial: { label: 'Partly public', hint: 'Some of it is public; the rest I can send on request.' },
    word: { label: 'My word', hint: 'No public record exists, so this rests on my word and on people who were there.' },
};

export const CLAIM_GROUPS: { id: ClaimGroup; title: string; intro: string }[] = [
    { id: 'milestones', title: 'Milestones', intro: 'The timeline in my bio, from 11 to 22.' },
    { id: 'work', title: 'Work and reach', intro: 'What I do now, and the numbers I quote.' },
    { id: 'hobbies', title: 'Hobbies', intro: 'The last line of my bio. Each one has a record behind it.' },
    {
        id: 'background',
        title: 'Personal background',
        intro: "These come from my About page. Some are about my family, so I've kept the detail to what supports the claim. I won't publish anyone's medical or financial records, but I'll share what's appropriate if it matters to a decision about me.",
    },
];

export const VERIFY_EMAIL = 'hi@rashadventure.com';
export const VERIFY_UPDATED = '20 Dec 2026';

// Identity block at the top of /verify (and of /verify.md and /llms.txt for AI agents).
export const VERIFY_IDENTITY: { label: string; value: string }[] = [
    { label: 'Full name', value: 'Muhammad Fathy Rashad' },
    { label: 'Goes by', value: 'Rashad, or Fathy (at university)' },
    { label: 'Born', value: 'April 2001. Every age on this site counts from that. Passport on request.' },
    { label: 'Nationality', value: 'Indonesian citizen, Malaysian permanent resident' },
    { label: 'Based in', value: 'Kuala Lumpur, Malaysia' },
    { label: 'Profiles', value: '[LinkedIn](https://linkedin.com/in/mfathyrashad) · [GitHub](https://github.com/mfrashad) · [Instagram](https://www.instagram.com/rashadventure/) · [TikTok](https://www.tiktok.com/@rashadventure) · [X](https://twitter.com/rashadventure)' },
    { label: 'Press', value: 'Bernama, The Star, The Borneo Post, Kosmo, Hankyoreh and more, all linked on [Mentions](/mentions)' },
];

// Papers, with DOIs, for the /verify JSON-LD, verify.md and llms.txt (so search engines and agents can match them to me).
export const PUBLICATIONS: { title: string; authors: string[]; venue: string; pages?: string; date: string; doi: string; url?: string; note?: string; award?: string; abstract?: string; /** Page about it on this site */ page?: string; pdf?: string }[] = [
    {
        title: 'CreativeGAN: Editing Generative Adversarial Networks for Creative Design Synthesis',
        authors: ['Amin Heyrani Nobari', 'Muhammad Fathy Rashad', 'Faez Ahmed'],
        venue: 'Proceedings of the ASME 2021 International Design Engineering Technical Conferences and Computers and Information in Engineering Conference (IDETC-CIE 2021)',
        date: '2021-08',
        doi: '10.1115/DETC2021-68103',
        url: 'https://arxiv.org/abs/2103.06242',
        note: 'With the MIT DeCoDE Lab.',
        page: '/projects/creativegan',
    },
    {
        title: 'Style Editing and Semantic Manipulation in Generative Adversarial Network for Video Synthesis',
        authors: ['Muhammad Fathy Rashad', 'Ho Tatt Wei'],
        venue: 'Proceedings of the International Symposium on Innovative Engineering 2021 (ISIE 2021), UTP Press',
        pages: '100-106',
        date: '2021-12-21',
        doi: '10.5281/zenodo.25332332',
        url: 'https://zenodo.org/records/25332332',
        note: 'First author. Gold Award at ISIE 2021. Based on the final-year project, with the supervisor as co-author.',
        award: 'Gold Award, ISIE 2021',
        page: '/research/style-editing-gan-video-synthesis',
        pdf: '/research/rashad-ho-2021-style-editing-gan-video-synthesis.pdf',
        abstract:
            'This paper studies the problem of video synthesis for face and full body animation where a given source image is animated by the motion of a driving video. Current video synthesis methods can condition the style and motion of the generated video through image and video input. However, these methods cannot continuously edit the speech or the semantic attributes of the video. This paper proposes a video synthesis framework where the motion, style and speech of the generated video can be semantically edited by integrating existing image synthesis, latent space semantic editing, speech synthesis, and video synthesis methods. To do semantic editing, an image synthesis network is trained on the domain of the source image, and semantic manipulation is performed in its latent space. A video synthesis module then uses the edited image as the source image that will be animated and uses a lip sync model to match the video with a generated speech. This paper also contributes new image datasets of face portrait arts, 2D character designs, and fashion models to demonstrate the proposed method’s capability in synthesizing facial and full-body animation.',
    },
];

export const claims: Claim[] = [
    {
        id: 'hacking-at-11',
        group: 'milestones',
        age: 11,
        title: 'Hacking at 11',
        patterns: ['hacking at (?:age )?11'],
        tooltip:
            "At 11, I taught myself to hack. Before I could really code, I hacked into about half my classmates' Facebook accounts with phishing pages I made and some social engineering. Then I told each of them, so they could secure their accounts. I didn't use any of them for anything.",
        strength: 'word',
        story: [
            'I got proper internet access when I was around 11. I read everything I could find about teenage hackers and kids who built companies from their bedrooms, and I wanted to be one of them.',
            'I tried to teach myself to code and kept failing. So I went the other way. I made fake Facebook login pages, then talked my classmates into logging in through them. By the end I could get into about half of my class.',
            "Then I told every one of them what I'd done and how, so they could change their passwords. I didn't do anything harmful with the accounts. What stayed with me was how much I could learn on my own: the internet was the biggest library in the world, and I'd barely started.",
            'It took me until 16 to actually learn to code (see [my first game](#first-game-16)).',
        ],
        proof: [{ label: 'The longer version, on my About page', href: '/about' }],
        onRequest: ['Introductions to classmates from that year, if they agree to talk to you.'],
        note: 'This was 2012 and nobody kept records. It is the one claim here that rests on my word.',
    },
    {
        id: 'university-at-15',
        group: 'milestones',
        age: 15,
        title: 'Entered university at 15',
        patterns: ['enter(?:ed|ing) university at 15'],
        tooltip:
            "I started the foundation programme at Universiti Teknologi PETRONAS (UTP) at 15 and my bachelor's at 16. I'd left school after Grade 9 and self-studied the two-year IGCSE syllabus in about four months, with borrowed textbooks and Khan Academy, skipping two years of school.",
        image: { src: '/proof/kosmo.webp', alt: 'Kosmo article headline: Dahulu pelajar UTP termuda, kini pengasas syarikat AI', caption: 'Kosmo, Oct 2025: "Once UTP\'s youngest student"' },
        strength: 'partial',
        story: [
            "I found out about the IGCSE in Grade 9 (Form 3), when I was 14. It's a British exam that normally comes after two more years of secondary school, and UTP accepted it for entry. If I could pass it, I could skip Grades 10 and 11.",
            "I couldn't afford tutors, so I borrowed textbooks, worked through Khan Academy and did past papers, while still going to my regular school during the day. My school taught in the local language and I barely spoke English, so I had to relearn every subject and every technical term in English as well. Each exam subject cost my parents money, so I took the minimum number. I got through the two-year syllabus in about four months.",
            "That got me into UTP's foundation programme at 15, the youngest in my cohort. I started my bachelor's at 16, picked Mechanical Engineering because the pictures looked like Iron Man, then switched to Computer Engineering after my first internship and overloaded my credits every semester to catch up.",
        ],
        proof: [
            { label: 'Kosmo (Oct 2025, in Malay): "Dahulu pelajar UTP termuda, kini pengasas syarikat AI"', href: 'https://www.kosmo.com.my/2025/10/01/dahulu-pelajar-utp-termuda-kini-pengasas-syarikat-ai/' },
            { label: 'UTP student profile (Nov 2021, archived copy)', href: 'http://web.archive.org/web/20260809162220/https://www.utp.edu.my/Pages/Students/Student%20Development%20and%20Services/Stories/Fathy-Rashad-A-Self-Starter-Who-Creates-Opportunities-for-Himself.aspx' },
        ],
        gallery: [{ src: '/proof/utp-chess-gold-2016.webp', caption: "2016, aged 15, in UTP's team at the International Student Sport Carnival (team chess gold)" }],
        onRequest: ['My passport (date of birth: 2 April 2001).', 'My Cambridge IGCSE certificate (November 2015 series, six subjects, sat at 14).', 'My UTP transcript and letter of completion.'],
        note: "Kosmo says I enrolled at 16. Both are right: I started the foundation (pre-university) programme at 15 and my bachelor's, in Mechanical Engineering, in September 2017 at 16. My final transcript says \"Semester admitted: September 2018\" because that's when I switched to Computer Engineering. The courses from my Mechanical year appear on it as credit transfers.",
    },
    {
        id: 'first-game-16',
        group: 'milestones',
        age: 16,
        title: 'Published my first game at 16',
        patterns: ['publish(?:ed|ing) (?:his|my) first game(?: at 16)?'],
        tooltip:
            "After five years of failing to learn to code, game development was the thing that stuck, because it was fun. At 16 I published two Unity games on Google Play, Dot Hit! and Cube Runner. Cube Runner reached about 1,900 installs.",
        image: { src: '/proof/cube-runner.webp', alt: 'Cube Runner gameplay on a phone', caption: 'Cube Runner, 2017' },
        strength: 'partial',
        story: [
            'I had tried to learn to code every year since I was 11 and gave up every time. At 16 I tried making games in Unity, and because it was actually fun, I kept going.',
            'I published two Android games in 2017, near the end of my foundation year: Dot Hit!, a 2D arcade game, and Cube Runner, a 3D endless runner. My CV from January 2020 lists Cube Runner at 1,900 installs with a 4.46 rating. That small portfolio is what got me my first tech internship a year later.',
        ],
        proof: [{ label: 'Both games are in the Projects section of my homepage', href: '/#projects' }],
        onRequest: ['My January 2020 CV and the achievements list I sent UTP in January 2021, both of which list the games and their installs.', 'A screen recording of Cube Runner.'],
        note: "Both games have since been taken off Google Play, so the store links no longer work, there's no archived copy, and my Gmail doesn't go back far enough to have the Play Console emails. The install figures come from my own CVs at the time.",
    },
    {
        id: 'startup-at-17',
        group: 'milestones',
        age: 17,
        title: 'Working at a startup by 17',
        patterns: ['working at a startup by 17', '(?:secured )?(?:his|my) first tech internship(?: at a startup)?'],
        tooltip:
            'My first tech job was a software engineering internship at Fave, a Malaysian fintech startup, from May to August 2018. I was 17 and the youngest tech intern there, still a mechanical engineering student.',
        strength: 'partial',
        story: [
            'I applied with the games I had built. Fave took me on as a software engineering intern (May to August 2018), working on their Ruby on Rails app: fixing bugs, writing tests, and automating a monthly PDF report that used to take 3 to 5 days of someone\'s time.',
            'That internship is why I switched from Mechanical to Computer Engineering. I had to take extra credits every semester to catch up, alongside part-time work.',
        ],
        proof: [{ label: 'LinkedIn (work history)', href: 'https://linkedin.com/in/mfathyrashad' }],
        onRequest: ["Fave's signed offer letter and internship contract (21 Mar 2018: \"Intern for Engineering Team\", 14 May to 31 Aug 2018).", 'UTP transcript showing the switch to Computer Engineering.'],
    },
    {
        id: 'tech-club-18',
        group: 'milestones',
        age: 18,
        title: 'Founded a tech club at 18',
        patterns: ['founded a tech club'],
        tooltip:
            "In 2019 I founded UTP's App Development Club and was its president. I was also on the core team, as tech lead, of Google's Developer Student Club at UTP. I taught eight workshops between July 2019 and March 2020, which is how I got over my fear of speaking.",
        image: { src: '/proof/utp-adc-president-cert.webp', alt: 'Certificate of appreciation to Muhammad Fathy Rashad as President of UTP App Development Club, signed by advisor Dr Patrick Sebastian', caption: 'President, UTP App Development Club' },
        strength: 'public',
        story: [
            "I had bad social anxiety, and nobody was going to hand a microphone to a nervous 18-year-old. So I started a club, which gave me a reason to teach. I founded the UTP App Development Club in 2019 and ran it as president.",
            "I taught eight workshops between July 2019 and March 2020: React Native (two), app development, GitHub, Git and GitHub, Flutter (two) and Firebase. Each one has a certificate of appreciation signed by the club's faculty advisor, Dr Patrick Sebastian.",
            "At the same time I was on the core team of Google's Developer Student Club at UTP, as its tech lead. The club's certificate and UTP's records list the role as \"Core Team Member\".",
        ],
        proof: [{ label: 'Workshops are listed with my talks', href: '/speaking' }],
        gallery: [
            { fit: 'contain', src: '/proof/utp-adc-president-cert.webp', caption: 'President, UTP App Development Club' },
            { fit: 'contain', src: '/proof/utp-adc-workshop-cert.webp', caption: 'Speaker, React Native Workshop 1 (3 Jul 2019), the first of eight' },
            { fit: 'contain', src: '/proof/dsc-core-team-cert.webp', caption: 'Developer Student Club UTP, 2019–2020 core team' },
        ],
        onRequest: ['All eight workshop certificates.', "The club's AGM report submitted to UTP (Jan 2020), listing me as president.", "UTP's testimonial (May 2021) listing both roles."],
    },
    {
        id: 'mit-research',
        group: 'milestones',
        age: 19,
        title: 'Published research with MIT at 19',
        patterns: [
            'published research (?:with MIT|on CreativeGAN)(?: on CreativeGAN| with MIT| in collaboration with MIT)?',
            'co-authored a (?:generative AI )?(?:research )?paper with MIT',
        ],
        tooltip:
            "An article I wrote on Towards Data Science caught the eye of MIT professor Faez Ahmed, and he invited me to work with his DeCoDE Lab remotely (Oct 2020 to Jun 2021). I'm second author of the CreativeGAN paper (ASME IDETC-CIE 2021), cited 60+ times.",
        image: { src: '/proof/paper-authors.webp', alt: 'CreativeGAN paper authors: Amin Heyrani Nobari, Muhammad Fathy Rashad, Faez Ahmed', caption: 'CreativeGAN, ASME IDETC-CIE 2021' },
        strength: 'public',
        story: [
            'I was writing AI tutorials on Medium to learn in public. On 25 Sep 2020, Towards Data Science published my article "Generating Novel Content without Dataset". Two days later, Prof. Faez Ahmed from MIT emailed me about it and invited me to a call.',
            'He gave me his lab\'s bicycle design dataset and one goal: generate novel bike designs. I sent back my first results ten days later. For the next eight months I joined the lab meetings across a 12-hour time difference, trained the generative, segmentation and novelty-detection models, ran the experiments on MIT SuperCloud and made the figures, alongside my final year and an internship.',
            'The work became "CreativeGAN: Editing Generative Adversarial Networks for Creative Design Synthesis", published at ASME IDETC-CIE 2021, with me as second author. I released the code and a demo notebook on GitHub.',
            'It\'s my first paper but not my only one. Later in 2021 my final-year project, on editing and generating videos with GANs, became a paper with my supervisor Dr Ho Tatt Wei, with me as first author: ["Style Editing and Semantic Manipulation in Generative Adversarial Network for Video Synthesis"](/research/style-editing-gan-video-synthesis), in the proceedings of the International Symposium on Innovative Engineering 2021 (UTP Press, pp. 100–106). I presented it at the symposium, which UTP ran online with nine KOSEN colleges in Japan on 21–22 December 2021, as one of 34 papers, and it won a Gold Award (see [valedictorian](#valedictorian)).',
        ],
        proof: [
            { label: 'arXiv: 2103.06242', href: 'https://arxiv.org/abs/2103.06242' },
            { label: 'ASME DOI: 10.1115/DETC2021-68103', href: 'https://doi.org/10.1115/DETC2021-68103' },
            { label: 'MIT DeCoDE Lab project page', href: 'https://decode.mit.edu/projects/creativegan/' },
            { label: 'Code on GitHub (my account)', href: 'https://github.com/mfrashad/creativegan' },
            { label: 'The article that started it (Towards Data Science, 25 Sep 2020)', href: 'https://medium.com/data-science/generating-novel-content-without-dataset-544107da4cc8' },
            { label: 'Citations on Semantic Scholar', href: 'https://www.semanticscholar.org/paper/998e84f59f9774348a8826b5ff39ab7d89a38be3' },
            { label: 'My second paper, first author (ISIE 2021, UTP Press, pp. 100–106): DOI 10.5281/zenodo.25332332', href: 'https://doi.org/10.5281/zenodo.25332332' },
            { label: 'UTP Press: ISIE 2021 proceedings page', href: 'http://press.utp.edu.my/index.php/isie2021/', note: 'the link the organisers emailed us; it no longer loads' },
            { label: 'ISIE 2021 Gold Award certificate', href: '/awards/isie-2021-gold-certificate.webp' },
            { label: 'ISIE 2021 paper presenter certificate', href: '/awards/isie-2021-presenter-certificate.webp' },
            { label: 'Bernama (Sep 2021)', href: 'https://www.bernama.com/en/general/news.php?id=2008546' },
        ],
        gallery: [
            { src: '/proof/arxiv.webp', caption: 'The arXiv listing' },
            { src: '/proof/medium.webp', caption: 'The article Prof. Ahmed found' },
            { src: '/proof/bernama.webp', caption: 'Bernama, 30 Sep 2021' },
        ],
        onRequest: ['The email thread with Prof. Ahmed from Sep and Oct 2020.', 'An introduction to my co-authors, if they agree.'],
        note: 'I started at 19 (October 2020). The paper came out in August 2021, when I was 20, which is why the press says 20.',
    },
    {
        id: 'valedictorian',
        group: 'milestones',
        age: 20,
        title: 'Graduated as valedictorian at 20',
        patterns: ['graduated (?:at 20 )?as valedictorian(?: at 20)?', 'valedictorian(?: at 20)?'],
        tooltip:
"I finished my Computer Engineering degree at UTP in 2021 with First Class Honours, and gave the graduates' speech at the 21st convocation in January 2022. My final-year project won three awards, including two golds.",
        image: { src: '/proof/valedictory-speech.webp', alt: 'Rashad at the podium in cap and gown, giving the valedictory speech at UTP', caption: "Giving the valedictory speech at UTP's 21st convocation" },
        strength: 'partial',
        story: [
            "I finished my degree in August 2021 (the Senate's completion date) with First Class Honours in Computer Engineering, CGPA 3.72/4.00. At the 21st convocation in January 2022, the committee asked me to give the speech representing the graduates in the hall. I was still 20.",
            'My final-year project, on GAN-based video synthesis and supervised by Dr Ho Tatt Wei, won three separate awards: the Gold FYP Award (Computer Engineering), a Bronze Award at SEDEX 47 (university-wide), and a Gold Award at the International Symposium on Innovative Engineering (ISIE) 2021 for the paper we wrote together. UTP ran the symposium online with nine KOSEN colleges in Japan on 21–22 December 2021; I presented our paper as one of 34, and it\'s now [on Zenodo](https://doi.org/10.5281/zenodo.25332332).',
        ],
        proof: [
            { label: 'ISIE 2021 Gold Award certificate', href: '/awards/isie-2021-gold-certificate.webp' },
            { label: 'ISIE 2021 paper presenter certificate', href: '/awards/isie-2021-presenter-certificate.webp' },
            { label: 'SEDEX 47 Bronze certificate', href: '/awards/sedex47-fyp-bronze-certificate.webp' },
            { label: 'The ISIE 2021 paper: DOI 10.5281/zenodo.25332332', href: 'https://doi.org/10.5281/zenodo.25332332' },
            { label: 'ISIE 2021 proceedings, UTP Press, pp. 100–106 (flipbook)', href: 'https://heyzine.com/flip-book/2928a5fd83.html#page/130' },
            { label: 'UTP Press: ISIE 2021 proceedings page', href: 'http://press.utp.edu.my/index.php/isie2021/', note: 'the link the organisers emailed us; it no longer loads' },
            { label: 'The Star (Oct 2021)', href: 'https://www.thestar.com.my/news/nation/2021/10/11/hard-work-pays-off' },
        ],
        gallery: [
            { src: '/proof/valedictory-speech.webp', caption: 'The valedictory speech, 21st convocation (UTP livestream)' },
            { src: '/proof/vc-award-stage.webp', caption: "On stage for the Gold Vice-Chancellor's Award and Best International Bachelor's Student" },
            { src: '/awards/isie-2021-gold-certificate.webp', caption: 'ISIE 2021 Gold Award' },
            { src: '/awards/isie-2021-presenter-certificate.webp', caption: 'ISIE 2021 paper presenter certificate' },
            { src: '/awards/sedex47-fyp-bronze-certificate.webp', caption: 'SEDEX 47 Bronze (FYP)' },
        ],
        onRequest: ['Degree certificate and transcript.', 'The convocation committee\'s email asking for the speech (31 Dec 2021).', "UTP's invitation to the Vice-Chancellor's Award Ceremony (1 Dec 2021).", "UTP's Best International Student certificate (21st convocation)."],
        note: 'UTP calls it the student representative speech; it never uses the word "valedictorian". There\'s no separate certificate for the Gold FYP award: the evidence is UTP\'s invitation to the Vice-Chancellor\'s award ceremony and the photo of me on stage.',
    },
    {
        id: 'ai-consulting',
        group: 'milestones',
        age: 21,
        title: 'Founded an AI consulting practice',
        patterns: ['founded an AI consulting company(?: at 21)?'],
        tooltip:
            "After graduating I worked as an independent AI consultant for clients in the US, Singapore, Italy, Taiwan and elsewhere, mostly on generative AI, until I went full-time on Cleve. About 90% of my clients found me through my free tutorials. I never pitched.",
        strength: 'partial',
        story: [
            'From late 2021 I consulted for companies outside Malaysia, in the US, Singapore, Italy, Taiwan and elsewhere, on generative AI projects, from building the models to advising on strategy. I never cold-pitched anyone. About 90% of clients came from the free technical tutorials I had written, which have over 500,000 views on Medium.',
            'When my About page says I earned "over 10K a month" at my peak, that\'s ringgit, not dollars: about RM12,000 a month, across three remote contracts at once.',
        ],
        proof: [
            { label: 'My technical writing on Medium / Towards Data Science', href: 'https://medium.com/data-science/generating-novel-content-without-dataset-544107da4cc8' },
            { label: 'Open-source projects on GitHub', href: 'https://github.com/mfrashad' },
        ],
        onRequest: ["A client's letter certifying my freelance contract (Idea Ink Consulting, Singapore, Feb 2023).", 'Payment records, with client details redacted unless they agree.', 'Client references.'],
        note: 'This was independent freelance and contract work under my own name, not a registered company. It started in October 2021, when I was 20.',
    },
    {
        id: 'cleve',
        group: 'work',
        title: 'Co-founder & CTO of Cleve',
        patterns: ['co-founder(?: & CTO)?'],
        tooltip:
            "Cleve is an AI personal-branding and knowledge-sharing app. I'm one of its three co-founders and lead engineering and the AI systems as CTO. I'm a director and shareholder of the company, Cleve Sdn Bhd.",
        image: { src: '/proof/kosmo.webp', alt: 'Kosmo profile of Rashad as founder of an AI company', caption: 'Kosmo, Oct 2025' },
        strength: 'public',
        story: [
            'Cleve helps people turn what they know into writing and posts. I co-founded it with Ash and Liz and run engineering and the AI systems as CTO.',
            "The company is Cleve Sdn Bhd, registered in Malaysia. Its company record with SSM (Malaysia's company registry) lists me as a director and shareholder. Anyone can buy that record from SSM e-Info.",
        ],
        proof: [
            { label: 'Cleve team page (founders: Ash, Liz, Rashad)', href: 'https://cleve.ai/about' },
            { label: 'SSM e-Info (search "Cleve Sdn Bhd"; paid, public)', href: 'https://www.ssm-einfo.my/' },
            { label: 'Kosmo (Oct 2025, in Malay)', href: 'https://www.kosmo.com.my/2025/10/01/dahulu-pelajar-utp-termuda-kini-pengasas-syarikat-ai/' },
        ],
        onRequest: ['The SSM company certificate and register of members.', 'My employment agreement and payslips.'],
        note: "If you check SSM, the dates are: company incorporated 11 Dec 2023; I've been paid by Cleve since February 2024; my shares were registered on 27 Mar 2024; I was appointed director on 31 Dec 2024. Antler's investment (Dec 2023) came just before my paperwork started.",
    },
    {
        id: 'cleve-revenue',
        group: 'work',
        title: 'US$5k+ monthly revenue within 6 months of launch',
        patterns: ['US\\$5k\\+? (?:in )?monthly revenue'],
        tooltip:
            "In January 2025, six months after paid subscriptions took off in July 2024, Cleve took in **RM 26,158 (about US$5.9k)** through Stripe, or about US$5.5k after refunds and fees. MRR grew **about 50% a month** for the first 8 months. Stripe's own charts are linked on my /verify page.",
        image: { src: '/proof/cleve-stripe-gross-volume.webp', alt: "Cleve's public Stripe page: gross volume of MYR 102,955.66 from July 2024 to June 2025, peaking in January 2025", caption: "Cleve's Stripe share page, Jul 2024 – Jun 2025" },
        strength: 'public',
        story: [
            "Cleve's paid subscriptions took off in July 2024; before that, MRR was under RM 140. In January 2025, six months later, Cleve took in RM 26,158 (about US$5.9k) through Stripe, or RM 24,534 (about US$5.5k) after refunds and fees. Over the first year, July 2024 to June 2025, it took in about RM 103,000 (about US$23k).",
            'MRR, the monthly value of active subscriptions, grew from RM 481 in July 2024 to RM 8,522 in January 2025 (17x) and peaked at RM 11,439 in March 2025. That averages about 50% growth a month over those 8 months. Paying subscribers went from 7 to 135 over the same stretch.',
            "The links below are Stripe's own share pages for Cleve's account, so the figures come straight from Stripe, not from me. I'm sharing them with my co-founders' permission.",
        ],
        proof: [
            { label: 'Stripe: gross volume, Jul 2024 – Jun 2025 (RM 102,956)', href: 'https://profile.stripe.com/@cleve/m/b9TMPE43' },
            { label: 'Stripe: net volume, Jan 2025 (RM 24,534 after refunds and fees)', href: 'https://profile.stripe.com/@cleve/m/52Tikls9' },
            { label: 'Stripe: MRR, Jul 2024 – Mar 2025 (RM 85 to RM 11,439)', href: 'https://profile.stripe.com/@cleve/m/PmcT4pr6' },
        ],
        gallery: [
            { src: '/proof/cleve-stripe-gross-volume.webp', caption: 'Gross volume, Jul 2024 – Jun 2025: MYR 102,955.66 (Stripe share page)' },
            { src: '/proof/cleve-stripe-net-jan-2025.webp', caption: 'Net volume, January 2025: MYR 24,534.20 after refunds and fees (Stripe share page)' },
            { src: '/proof/cleve-stripe-mrr.webp', caption: 'MRR, Jul 2024 – Mar 2025: MYR 84.92 to MYR 11,439.32 (Stripe share page)' },
            { src: '/proof/cleve-stripe-dashboard-gross-jan-2025.webp', caption: "Cleve's Stripe dashboard: MYR 26,158.77 gross in January 2025" },
            { src: '/proof/cleve-stripe-dashboard-mrr-jan-2025.webp', caption: "Cleve's Stripe dashboard, MRR over all time: MYR 8,521.52 on 31 Jan 2025, with the monthly figures below (screenshot 20 Dec 2026)" },
            { src: '/proof/cleve-stripe-dashboard-mrr-peak.webp', caption: "Cleve's Stripe dashboard: MRR peaked at MYR 11,439.32 on 31 Mar 2025 and is about MYR 3,400 today" },
        ],
        onRequest: ['Monthly paying-subscriber counts from Stripe.'],
        note: 'US$5k is the revenue that came in during January 2025, not MRR. Yearly plans are paid up front, so a month\'s revenue can be well above MRR; Cleve\'s MRR peaked at about RM 11,400 (about US$2.6k). These figures cover the months after July 2024. MRR fell after its March 2025 peak and is about RM 3,400 today (Dec 2026), as the dashboard screenshots show. USD amounts use about 4.45 ringgit to the dollar, the early-2025 rate.',
    },
    {
        id: 'venture-backed',
        group: 'milestones',
        age: 22,
        title: 'Co-founded a venture-backed startup at 22',
        patterns: ['co-founded (?:his current |a )?venture-backed startup(?: at 22)?', 'a venture-backed startup'],
        tooltip:
            "That's Cleve. Antler, the early-stage VC firm, backed it; its January 2024 announcement lists Cleve among its Malaysian investments. I was 22.",
        image: { src: '/proof/antler.webp', alt: "Antler's announcement listing Cleve among the Malaysian startups it backed", caption: "Antler's announcement, Jan 2024" },
        strength: 'public',
        story: [
            "Cleve is one of the seven Malaysian startups in Antler's January 2024 announcement of its Southeast Asia investments. I was 22 then. Investment documents are confidential, but Antler's announcement is public.",
        ],
        proof: [{ label: "Antler's announcement (Jan 2024)", href: 'https://www.antler.co/blog/antler-backs-7-startups-with-7700-000-pre-seed-funding-in-malaysia' }],
        onRequest: ['Investment documents, only with my co-founders\' and the investor\'s agreement.'],
    },
    {
        id: 'users',
        group: 'work',
        title: '40,000 Cleve users; 100,000+ reached',
        patterns: ['(?:over )?\\d[\\d,.]*K?\\+? (?:users|people)(?: reached)?'],
        tooltip: 'Two numbers, two things. **40,000** is Cleve\'s user count, shown on the cleve.ai homepage ("Loved by 40,000 users globally"). **100,000+** is LinkedIn Unwrapped, Cleve\'s free year-in-review tool, which about 110,000 people used in 2024. "Users impacted" counts the second.',
        image: { src: '/proof/cleve-users.webp', alt: 'cleve.ai homepage: Loved by 40,000 users globally', caption: 'cleve.ai homepage, Dec 2026' },
        strength: 'public',
        story: ['The 40,000 figure is Cleve\'s user count, shown on its homepage. Separately, our "LinkedIn Unwrapped" campaign was used by more than 100,000 people.'],
        proof: [{ label: 'cleve.ai homepage', href: 'https://cleve.ai' }],
        onRequest: ['A screenshot of the user count from our admin dashboard.'],
    },
    {
        id: 'talks',
        group: 'work',
        title: '30+ talks',
        patterns: ['(?:delivered )?\\d+\\+? talks'],
        tooltip:
            'Talks and panels at universities, companies and government bodies since 2019, including an AI briefing for diplomats at IDFR, Malaysia\'s Institute of Diplomacy and Foreign Relations (Nov 2025). Every one is listed with photos.',
        image: { src: '/speaking-images/idfr-ai-work-2025/02.webp', alt: 'Rashad speaking at IDFR', caption: 'IDFR, 25 Nov 2025' },
        more: { label: 'See every talk', href: '/speaking' },
        strength: 'public',
        story: [
            'I started with free workshops for other students in 2019 because I was scared of speaking and wanted the practice. Since then I\'ve given 30+ talks and panels, including "AI@Work: Innovating Diplomacy" for about 50–100 diplomats at IDFR on 25 Nov 2025.',
        ],
        proof: [{ label: 'Every talk, with dates, hosts and photos', href: '/speaking' }],
        gallery: [{ src: '/proof/speaking.webp', caption: 'The list on /speaking' }],
        onRequest: ['Invitations and certificates of appreciation from the organisers.'],
    },
    {
        id: 'audience',
        group: 'work',
        title: 'Content creator',
        patterns: ['\\d[\\d,.]*(?:K|M)?\\+? (?:views|followers)', '\\d+ million\\+? views'],
        tooltip:
            'About **40K followers** across TikTok, Instagram, LinkedIn and X (about **30K** on TikTok and Instagram alone, which is the number some older posts use), and **over 10 million views** across my videos. My portfolio shows the numbers per video.',
        strength: 'public',
        story: [
            'I make videos on AI, online safety and public-interest issues, plus brand work. Follower counts are visible on each profile; per-video numbers are on my portfolio page.',
        ],
        proof: [
            { label: 'Portfolio with per-video numbers', href: '/content' },
            { label: 'Instagram @rashadventure', href: 'https://www.instagram.com/rashadventure/' },
            { label: 'TikTok @rashadventure', href: 'https://www.tiktok.com/@rashadventure' },
        ],
        onRequest: ['Platform analytics screenshots.'],
    },
    {
        id: 'hackathons',
        group: 'work',
        title: 'Hackathons: judged 15+, won 5',
        patterns: ['judges hackathons', 'won \\d+ hackathons'],
        tooltip:
            "I've judged or mentored at 15+ hackathons, including Malaysia's 2026 National AI Competition. As a student I won prizes at 5, including the US$2,000 Prize for Advanced AI at the SAAI Factory Hackathon on Art and AI (2021). I count a placing as a win: the 5 are three awards, a first runner-up and a top-3 finish.",
        image: { src: '/proof/saai-prize-cert.webp', alt: 'SAAI Factory certificate: Prize for Advanced AI, GANCreate', caption: 'SAAI Factory, Prize for Advanced AI (2021)' },
        more: { label: 'See every hackathon', href: '/hackathons' },
        strength: 'public',
        story: [
            'As a student I won at five hackathons and build competitions, plus a consolation prize at a sixth:',
            '**SAAI Factory Hackathon on Art and AI** (2021): Prize for Advanced AI, US$2,000, for GANCreate. **i-UM Disrupt** (8 Mar 2020): First Runner-Up, RM1,000. **DSC KitaHack** (Apr 2020): one of the top 3 teams. **MLH Local Hack Day: Share** (2020): Best Open Source Project. **SEDEX 42** (Nov 2019), UTP\'s science and engineering design competition: the Chairman\'s Award, out of 170 teams, for Aide Glass, smart glasses that transcribe speech for deaf people. Plus a consolation prize at the **UTM University Open Virtual Hackathon** (Oct 2020).',
            "Since then I've judged or mentored at 15+, including KitaHack 2025 and the 2026 National AI Competition (2,000+ participants).",
        ],
        proof: [{ label: 'Every hackathon, with results and photos', href: '/hackathons' }],
        gallery: [
            { fit: 'contain', src: '/proof/saai-prize-cert.webp', caption: 'SAAI Factory: Prize for Advanced AI (2021)' },
            { src: '/proof/ium-disrupt-2020-cheque.webp', caption: 'i-UM Disrupt 2020: First Runner-Up' },
            { fit: 'contain', src: '/proof/kitahack.webp', caption: 'DSC KitaHack 2020 results' },
            { src: '/proof/sedex42-chairmans-award.webp', caption: "SEDEX 42: the Chairman's Award trophy (Nov 2019)" },
        ],
        onRequest: ['SAAI\'s winner email and the prize payment receipt (Dec 2021).', 'Certificates for i-UM Disrupt and the UTM hackathon.', 'Judge invitations and certificates (KitaHack 2025, National AI Competition 2026).'],
        note: "SEDEX is a university-wide design competition rather than a classic 24-hour hackathon, but it's the same idea: teams build a working project and judges pick winners. I count it among the five.",
    },
    {
        id: 'malaysian-ai',
        group: 'work',
        title: 'AI Resident at Malaysian.AI',
        patterns: ['AI Resident at Malaysian\\.AI'],
        tooltip:
            "Malaysian.AI is a residency and community for AI builders in Kuala Lumpur, hosted at the VC firm 500 Global's office. Cleve is one of its resident teams. It's a community, not a job.",
        strength: 'partial',
        story: ["Malaysian.AI is a residency and community for AI builders in Kuala Lumpur, hosted at 500 Global's office. Cleve, my company, is one of its resident teams. It isn't employment."],
        proof: [
            { label: 'malaysian.ai/residency lists Cleve, my company, among its resident teams', href: 'https://malaysian.ai/residency' },
            { label: 'malaysian.ai', href: 'https://malaysian.ai' },
        ],
        onRequest: ['Introductions to other residents or the people who run the residency, if they agree.'],
    },
    {
        id: 'linkedin-unwrapped',
        group: 'work',
        title: 'LinkedIn Unwrapped: 100,000+ people',
        patterns: ['LinkedIn Unwrapped'],
        tooltip:
            "Cleve's free year-in-review for LinkedIn posts. The 2024 edition went viral and reached about 110,000 users in four weeks.",
        strength: 'partial',
        story: [
            "LinkedIn Unwrapped is Cleve's free \"Spotify Wrapped\" for your LinkedIn year. People shared their recap on LinkedIn, which spread it further. The 2024 edition reached about 110,000 users in its first four weeks.",
        ],
        proof: [{ label: 'MagicPost\'s roundup of LinkedIn Wrapped tools ("its 2024 edition reached 110,000 users in four weeks")', href: 'https://magicpost.in/blog/best-linkedin-wrapped-tools' }],
        onRequest: ['A screenshot of the usage numbers from Cleve\'s analytics.'],
    },
    {
        id: 'build-for-public',
        group: 'work',
        title: 'Build for Public',
        patterns: ['buildforpublic\\.com'],
        tooltip:
            'A volunteer community I started in 2026. Builders make websites and tools for non-profits, then teach their staff to maintain them with AI. Our first meetup, on 5 July 2026, shipped two NGO websites in a day.',
        strength: 'public',
        story: [
            "My mum asked me for years to build her school's website. When I said I was too busy, she told me to teach other people and build a team instead. Build for Public is that team: volunteer builders who make websites and tools for non-profits and teach the staff to keep them running with AI. Our first meetup in Kuala Lumpur, on 5 July 2026, shipped two NGO websites in a day.",
        ],
        proof: [
            { label: 'buildforpublic.com', href: 'https://buildforpublic.com' },
        ],
        onRequest: ['Introductions to the NGOs we have built for.'],
    },
    {
        id: 'try-new-things',
        group: 'hobbies',
        age: 21,
        title: 'A year of trying new things',
        patterns: [],
        links: ['/hobbies', '/achievements'],
        tooltip:
            'When I turned 21, I gave myself a year to try as many new things as I could: skydiving, surfing, snowboarding, scuba diving, co-piloting a plane, solo travel. It ran to a year and a half and **50+ things**. My [hobbies page](/hobbies) has photos of 91 of them.',
        image: { src: '/proof/hobbies-grid-card.webp', alt: 'Hobby photos: snowboarding, skydiving, travel, caving, skiing, indoor skydiving, paintball, whitewater rafting', caption: 'Eight of the 91 on my hobbies page' },
        strength: 'public',
        story: [
            "I turned 21 in April 2022 and realised I'd spent most of my life studying and working. I had a long list of things I'd always wanted to try and kept putting off because they seemed too expensive or too risky.",
            'So I gave myself a deadline: one year to cross off as many as I could. It ran to about a year and a half, and I got through 50+ of them: skydiving, surfing, snowboarding and skiing, scuba diving and freediving, co-piloting a plane, rock climbing, dancing, sandboarding and solo travel.',
            "Most of it cost far less than I'd assumed. Co-piloting a plane was a one-day trial programme for about RM800, not a pilot's licence. When something wasn't available in Malaysia, like snow sports or skydiving, I went to the nearest country that had it.",
            'I wrote up how I picked and planned everything in [Bucket List Phase](/blog/2024_01_15-bucket-list-phase).',
        ],
        proof: [
            { label: 'My hobbies page: 91 hobbies, each with a photo or video', href: '/hobbies' },
            { label: 'Bucket List Phase: how I planned it (blog, Jan 2024)', href: '/blog/2024_01_15-bucket-list-phase' },
        ],
        gallery: [{ fit: 'contain', src: '/proof/hobbies-grid.webp', caption: 'Snowboarding, skydiving, bouldering, travel, caving and more from the hobbies page' }],
    },
    {
        id: 'diving',
        group: 'hobbies',
        title: 'PADI Rescue Diver',
        patterns: [],
        links: ['/diving'],
        tooltip:
            "I'm a certified **PADI Rescue Diver** (May 2023), trained to prevent and handle dive emergencies, and a Molchanovs Wave 1 freediver. 25+ dives across Malaysia, Indonesia, the Philippines and Thailand. Deepest so far: 30 m on scuba, 15 m on one breath.",
        image: { src: '/proof/padi-rescue-card.webp', alt: 'PADI account page: EFR completed 8 May 2023, Rescue Diver completed 7 May 2023, Advanced Open Water completed 4 May 2023', caption: 'My PADI account' },
        strength: 'public',
        story: [
            'Diving started as one item on my [bucket list](#try-new-things). I got my PADI Open Water in February 2022 on Tioman, then went back for more on Perhentian Island in May 2023: Advanced Open Water on 4 May, **Rescue Diver** on 7 May, and Emergency First Response (CPR and first aid) on 8 May. Rescue Diver is the level where you learn to spot problems early, handle panicked divers and bring an unresponsive diver to the surface.',
            "I also trained as a freediver with Molchanovs and was certified Wave 1 (depth and pool) on 17 July 2023. Highlights from 25+ dives: night and wreck dives, Moalboal in the Philippines, an underwater volcano off Sabang, and sharks and whale sharks.",
        ],
        proof: [{ label: 'My diving page: dive sites, certifications and the marine life I have seen', href: '/diving' }],
        gallery: [
            { fit: 'contain', src: '/proof/padi-certifications.webp', caption: 'All four PADI certifications, from my PADI account (diver numbers hidden)' },
            { src: '/proof/molchanovs-w1-card.webp', caption: 'Molchanovs Wave 1 freediver card, 17 Jul 2023 (ID and birthdate hidden)' },
            { src: '/proof/rescue-efr-training.webp', caption: "Emergency First Response (CPR) training on Perhentian Island, from the dive centre's Instagram story" },
            { src: '/proof/scuba-school.webp', caption: 'From one of my dives' },
        ],
        onRequest: ['My PADI diver numbers, which any PADI dive centre can look up.'],
    },
    {
        id: 'reading',
        group: 'hobbies',
        title: 'Reading',
        patterns: [],
        links: ['/books'],
        tooltip:
            'I log every book I finish on Hardcover: **about 100 so far**, all on my [Hardcover profile](https://hardcover.app/@mfrashad). My [books page](/books) pulls in most of them, grouped by the year I read them.',
        strength: 'public',
        story: [
            'I log every book I finish on Hardcover: about 100 so far, all listed on my Hardcover profile. My [books page](/books) pulls most of them in from its API, grouped by year; it leaves out the light web-serial fiction I read for fun.',
        ],
        proof: [
            { label: 'My books page', href: '/books' },
            { label: 'My Hardcover profile (@mfrashad)', href: 'https://hardcover.app/@mfrashad' },
        ],
    },
    {
        id: 'writing',
        group: 'hobbies',
        title: 'About 500K views on Medium',
        patterns: [],
        links: ['/blog'],
        tooltip:
            "I started writing about AI on Medium in 2019, and my first month got 20 views. The articles went on to reach about **500K views**, most through Towards Data Science. They brought in 90% of my freelance clients without me pitching anyone, and they're how MIT found me.",
        image: { src: '/proof/medium-stats.webp', alt: 'Medium stats table: views, reads and earnings for ten stories, led by How I built an AI Text-to-Art Generator at 174K views', caption: 'My Medium stats dashboard' },
        strength: 'partial',
        story: [
            'I started writing on Medium in late 2019, explaining the AI papers and projects I was learning from. My first month (October 2019) got 20 views.',
            'I kept going, and Towards Data Science, one of the biggest publications on Medium at the time, started publishing my articles. How I Built an AI Text-to-Art Generator reached 174K views on its own, and Generating Anime Characters with StyleGAN2 reached 94K. Through the Medium Partner Program the articles earned about **US$2,970** between 2020 and 2026 (about US$2,080 reached me after US tax was withheld), peaking at US$212 in a single month in late 2021.',
            "The bigger payoff was who read them. Hundreds of people reached out: readers, founders, recruiters, researchers. About 90% of my freelance clients came through the articles, and I never had to pitch. That's how my [AI consulting](#ai-consulting) work started, and how an MIT professor found me, which led to [the CreativeGAN paper](#mit-research).",
            'These days I write on this [blog](/blog) instead.',
        ],
        proof: [
            { label: 'My Medium profile (@mfrashad)', href: 'https://medium.com/@mfrashad' },
            { label: 'How I Built an AI Text-to-Art Generator (Towards Data Science, Oct 2021)', href: 'https://medium.com/data-science/how-i-built-an-ai-text-to-art-generator-a0c0f6d6f59f' },
            { label: 'Generating Anime Characters with StyleGAN2 (Towards Data Science, Sep 2020)', href: 'https://medium.com/data-science/generating-anime-characters-with-stylegan2-6f8ae59e237b' },
        ],
        gallery: [
            { fit: 'contain', src: '/proof/medium-stats.webp', caption: 'Views, reads and earnings for my ten main stories' },
            { fit: 'contain', src: '/proof/medium-payouts.webp', caption: 'Medium payout history: 55 payouts from July 2020, best month November 2021' },
            { fit: 'contain', src: '/proof/medium-messages.webp', caption: 'Messages from readers, founders and researchers (names blurred)' },
            { fit: 'contain', src: '/proof/freelance-inquiries.webp', caption: 'Freelance and job inquiries that came in through the articles' },
        ],
        onRequest: ['My full Medium payout history (55 payouts, July 2020 to February 2026).', "Medium's emails: Towards Data Science accepting my articles.", 'A screen-share of my live Medium stats.', 'Introductions to past clients who found me through the articles, if they agree.'],
        note: "Medium doesn't show view counts publicly, so these figures come from my stats dashboard. The ten stories in the screenshot add up to about 460K views as of when it was taken; I can show you the live total. Earnings are from the payout history: US$2,972 gross, US$892 withheld as US tax, US$2,080 paid out.",
    },
    {
        id: 'movies',
        group: 'hobbies',
        title: 'Watching movies',
        patterns: [],
        links: ['/movies'],
        tooltip: 'I log the films I watch on Letterboxd: **106 so far**, with my ratings. My [movies page](/movies) shows them all.',
        strength: 'public',
        story: ['I log the films I watch on Letterboxd, with ratings, and my [movies page](/movies) pulls them in. That comes to 106 films so far.'],
        proof: [
            { label: 'My movies page', href: '/movies' },
            { label: 'My Letterboxd profile (@mfrashad)', href: 'https://letterboxd.com/mfrashad/' },
        ],
    },
    {
        id: 'first-in-family',
        group: 'background',
        title: 'First in my family to study STEM',
        patterns: [],
        tooltip:
            "Neither of my parents studied science or engineering, so there was nobody at home to ask about degrees or tech careers. I'm the first engineer in my family.",
        strength: 'word',
        story: [
            "Nobody in my family had studied science or engineering, so I worked out degrees, internships and the tech industry on my own. When I had to pick a major, I googled pictures of \"Iron Man\" and \"robotics\" and chose the degree whose pictures looked closest. That's how I started in Mechanical Engineering.",
        ],
        proof: [],
    },
    {
        id: 'immigrant-no-scholarship',
        group: 'background',
        title: 'Immigrant family, no scholarships or student loans',
        patterns: [],
        tooltip:
            "My parents moved from Indonesia to Kuala Lumpur. I was born and grew up in Malaysia, but since both my parents are Indonesian, I only got Indonesian citizenship. Malaysia's government scholarships and its PTPTN student loan are for Malaysian citizens, so I couldn't get them. Welfare aid and companies' charity programmes (CSR) paid part of my fees.",
        strength: 'partial',
        story: [
            'My parents moved from Indonesia to Kuala Lumpur and built everything from scratch: careers, a car, a home. I was born and grew up in Malaysia, but Malaysia doesn\'t give citizenship by birth alone, and since both my parents are Indonesian, I only got Indonesian citizenship. Today I\'m a Malaysian permanent resident.',
            "That shut me out of most funding. Malaysian government scholarships and PTPTN, the national student loan, require Malaysian citizenship, and Indonesian scholarships were for students studying in Indonesia. UTP charged me international fees. Welfare aid and companies' charity programmes (CSR) paid part of my tuition.",
        ],
        proof: [{ label: "PTPTN's eligibility rules (citizens only), as published by MMU", href: 'https://www.mmu.edu.my/ptptn/' }],
        onRequest: ['Passport and Malaysian PR card.'],
        note: 'My UTP transcript prints "Citizenship: Malaysia" next to my MyPR (permanent resident) number. I\'m not a Malaysian citizen: UTP\'s own testimonial lists me as a permanent resident, and UTP gave me its Best International Student award.',
    },
    {
        id: 'low-income',
        group: 'background',
        title: 'Low-income household',
        patterns: [],
        tooltip:
            "Six of us lived in Kuala Lumpur mostly on my dad's salary. My mum was a housewife who sometimes earned a little extra selling snacks or giving Quran lessons. I first learned the figure at 15 or 16, when we applied for aid for my education: around RM5,000 (about US$1,200) a month, and it had been lower when I was younger. That put us in the bottom 40% of Kuala Lumpur households, the group Malaysia calls **B40** and aims most of its aid at.",
        strength: 'partial',
        story: [
            "Six of us lived in Kuala Lumpur, Malaysia's most expensive city, mostly on my dad's salary. My mum was a housewife who sometimes earned a little extra selling snacks or giving Quran lessons.",
            "I only learned the actual number at 15 or 16, when we applied for welfare aid for my education: around RM5,000 a month. That was after years of it slowly going up. When I was small, up to about 8, I believe it was under RM3,000 (about US$720), and at some point between 8 and 15 it rose to somewhere around RM3,000–5,000. Our situation kept improving as we grew up.",
            "For scale: Malaysia sorts households by income into B40 (the bottom 40%, the group most government aid is aimed at), M40 (the middle 40%) and T20 (the top 20%). In 2016, the year I turned 15, a Kuala Lumpur household earning under RM7,640 a month (about US$1,840) was in the city's bottom 40%, and the median household earned RM9,073 (about US$2,190). Our RM5,000 was well below that line, and it was split six ways. We had no inherited house, no savings and no safety net.",
        ],
        proof: [
            { label: 'Malay Mail on Khazanah Research Institute\'s report (2016 DOSM figures): KL B40 line at RM7,640, KL median RM9,073', href: 'https://www.malaymail.com/news/malaysia/2018/10/15/why-a-rich-household-in-kelantan-is-considered-a-low-income-one-in-kl/1683023' },
            { label: 'DOSM: Household Income and Basic Amenities Survey 2016', href: 'https://www.dosm.gov.my/portal-main/release-content/report-of-household-income-and-basic-amenities-survey-2016' },
            { label: 'DOSM dashboard: Kuala Lumpur household income today', href: 'https://open.dosm.gov.my/dashboard/household-income-expenditure/kul' },
        ],
        note: "I only saw the real figure when we applied for aid at 15 or 16; the amounts before that are my best estimate. The public numbers are for scale; dollar figures use 2016's average rate of about RM4.15 to the US dollar. My family's own income records stay private unless they matter to your decision, for example for need-based aid.",
    },
    {
        id: 'earning-at-17',
        group: 'background',
        title: 'Earning my own money since 17',
        patterns: [],
        tooltip:
            "I've earned my own money since 17: first my internship at Fave, then freelance web and app work through university. My parents still gave me a small allowance, so I wasn't fully self-supporting.",
        strength: 'partial',
        story: [
            'My first paid work was the Fave internship in 2018, at 17. Through university I took freelance web and app projects for clients, alongside a full course load. From 21 I helped pay my sister\'s university fees, together with my parents.',
        ],
        proof: [{ label: 'LinkedIn (work history)', href: 'https://linkedin.com/in/mfathyrashad' }],
        onRequest: ["Fave's internship contract (RM700 a month allowance, May–Aug 2018).", 'Freelance invoices and payment records.'],
    },
    {
        id: 'dad-stroke',
        group: 'background',
        title: "My dad's stroke",
        patterns: [],
        tooltip:
            "In January 2026, when I was 24, my dad had a stroke and had to stop working. Neither of my parents had insurance. I covered the diagnosis and hospital visits, and I'm now the main earner, alongside my brother, for a family paying two university fees.",
        strength: 'word',
        story: [
            "The hardest stretch for my family wasn't when I was a kid. It's now. In January 2026, when I was 24, my dad had a stroke and had to stop working. Neither of my parents had health insurance.",
            "I paid for the initial costs: the diagnosis and the hospital visits. Since then the household has run on two incomes, my brother's and mine, and mine is the larger. Those cover the house and everyday costs, plus university fees for both my sister and my brother.",
        ],
        proof: [],
        note: "I won't publish my dad's medical records or our bills. If this is relevant to a decision about me, ask and I'll share what's appropriate.",
    },
    {
        id: 'math-olympiad',
        group: 'background',
        title: 'Maths: a gold at 11, a national top 10 and a free olympiad camp',
        patterns: [],
        tooltip:
            'At 11 I won first place in primary-school maths at SILN 2012 in Bali, a competition between Indonesian schools abroad. Later that year I placed in the national top 10 of the Fakhruddin ArRazi Competition, which drew **5,140 students from 530 schools** in 18 cities. That got me a **free place at an olympiad training camp** in Jakarta. In 2013 I reached its national final again.',
        image: { src: '/proof/frc-2013-medal-card.webp', alt: 'Rashad, aged 12, receiving a medal at the Fakhruddin ArRazi Competition 2013 final', caption: 'Fakhruddin ArRazi Competition final, Nov 2013' },
        strength: 'partial',
        story: [
            'My school, Sekolah Indonesia Kuala Lumpur, is the Indonesian government\'s school in Kuala Lumpur, set up in 1969 under the embassy for Indonesian families living here. It teaches Indonesia\'s national curriculum, not an international one, and as far as I remember the fees were about RM60 (around US$20) a month. It was small and had no olympiad programme. In May 2012, at 11, I won first place in primary-school maths at SILN in Bali, a competition between Indonesia\'s schools abroad. My school\'s own Facebook album lists the result.',
            'In November 2012, in sixth grade, I represented the school at the Fakhruddin ArRazi Competition (maths and Islamic studies) in Jakarta and placed in its national top 10. That year it drew 5,140 students from 530 schools across 18 Indonesian cities, 3,360 of them from primary schools like me. That got me invited, for free, to an intensive maths olympiad training camp in Jakarta. I believe it was run by Klinik Pendidikan MIPA (KPM), which organised the competition with Majalah Gontor. In 2013, when its rounds ran in 30 cities, I qualified for the national final in Depok, one of six students from my school.',
            "That camp is where I first saw inequality up close. I'd been top of my class without trying, and there I sat next to kids who'd had years of coaching and paid academies. In 2016 I also sat ASMO, an international maths olympiad held in Malaysia. I placed in its top 100, and I believe in the top 50; my teacher posted that my result had improved on the year before.",
        ],
        proof: [
            { label: 'SIKL fees around 2012: RM1,000 to register, RM60 a month per child (Migas-Indonesia mailing list)', href: 'https://groups.google.com/g/migas-indonesia-google/c/E5AlBsUuxjA', note: 'needs a Google login' },
            { label: 'My school\'s blog: representing SIKL at the Fakhruddin ArRazi Competition 2012 in Jakarta (24 Nov 2012)', href: 'https://sikualalumpur.wordpress.com/2012/11/24/news-update/' },
            { label: 'Hidayatullah, 13 Oct 2012: FRC 2012 drew 5,140 students from 530 schools in 18 cities (in Indonesian)', href: 'https://hidayatullah.com/berita/nasional/2012/10/13/63348/fachrudin-ar-razi-competition-siap-bentuk-ilmuwan-intelektual-paham-al-quran.html' },
            { label: 'Another school\'s report on FRC 2013: rounds in 30 cities, final on 24 Nov 2013 in Depok (in Indonesian)', href: 'https://mutiarahati.sch.id/fakhruddin-ar-razi-competition-frc-2013/' },
        ],
        gallery: [
            { fit: 'contain', src: '/proof/siln-2012-gold-post.webp', caption: 'May 2012: "gold medal for primary-school maths" at SILN Bali' },
            { src: '/proof/siln-2012-school-album.webp', caption: "My school's album: SILN Bali 2012, including 1st place in primary maths" },
            { src: '/proof/frc-2012-jakarta.webp', caption: 'Nov 2012: representing my school at the Fakhruddin ArRazi Competition in Jakarta' },
            { fit: 'contain', src: '/proof/frc-2013-finalists.webp', caption: "Nov 2013: my teacher's announcement of the six students who reached the final, naming Majalah Gontor and KPM as organisers" },
            { src: '/proof/frc-2013-medals.webp', caption: 'Nov 2013: medals and certificates at the final' },
            { fit: 'contain', src: '/proof/asmo-2016-post.webp', caption: 'Jul 2016: ASMO result post from my teacher' },
        ],
        note: "These are posts and photos from my school, teachers and family at the time. The competitions' rank lists from 2012–13 aren't online, so the exact top-10 placing rests on my word (the 5,140 figure covers every grade that year; I don't know how many sat mine), and so does the camp: I have no papers from it, and I'm fairly but not fully sure KPM ran it. The same goes for my ASMO 2016 rank: ASMO's ranking page from that year wasn't archived. On the school itself: Indonesian news describes it as government-owned, but Indonesia's school registry lists its junior high as private and Wikipedia calls it a \"private, international school\", so its formal status is muddled. It isn't an international school in the usual sense: there's no IB or British curriculum, and its pupils are mostly Indonesian families in Malaysia. The RM60 a month is from memory; someone on an Indonesian oil-and-gas mailing list quoted the same around 2012 (RM1,000 to register, then RM60 a month per child; linked below).",
    },
    {
        id: 'parents-school',
        group: 'background',
        title: "My parents' schools in Aceh",
        patterns: [],
        tooltip:
            "My mum was a housewife most of her life, then went back to study in her fifties and earned a degree in education. With money pooled from relatives and donors, my parents opened fee-free schools for underprivileged children in rural Aceh, Indonesia.",
        strength: 'word',
        story: [
            "My mum spent most of her life as a housewife. Now and then she earned a little extra, selling snacks or giving Quran lessons. In her fifties she went back to study and earned a degree in education.",
            "She opened a school in her late mother's village in rural Aceh, which had been my grandmother's wish, and now runs another in my dad's village full time. The schools charge no fees: my parents cover the children's food, housing and education with money pooled from relatives and donors. Almost all the children come from poor families.",
        ],
        proof: [],
        onRequest: ['Photos of the schools, and an introduction to my parents.'],
    },
];

export const claimsById: Record<string, Claim> = Object.fromEntries(claims.map((c) => [c.id, c]));

// The slim version the homepage bio ships to the browser.
export type HoverClaim = Pick<Claim, 'id' | 'age' | 'title' | 'patterns' | 'links' | 'tooltip' | 'image' | 'strength' | 'more'>;
export const hoverClaims: HoverClaim[] = claims.map(({ id, age, title, patterns, links, tooltip, image, strength, more }) => ({ id, age, title, patterns, links, tooltip, image, strength, more }));
export const hoverClaimsById: Record<string, HoverClaim> = Object.fromEntries(hoverClaims.map((c) => [c.id, c]));
