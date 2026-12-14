// Centralized configuration for all hackathon content.
// Update dates, venue, countdown target, Unstop URL, prizes, sponsors, and contact details here.

export const hackathonConfig = {
  event: {
    name: 'HACKQUINOX',
    editionNumeral: '3.0',
    edition: '2027 Edition',
    themeLabel: 'The Road to Vice City',
    tagline: 'Build the Next Frontier of Intelligent & Resilient Technology',
    subTagline:
      'A 24-hour collegiate innovation sprint bringing together developers, designers, and problem-solvers to engineer real-world solutions.',
    dates: '6th and 7th February 2027',
    venue: 'Fr. Conceicao Rodrigues Institute of Technology, Vashi, Navi Mumbai.',
    mode: 'Offline (24-Hour On-Campus Hackathon)',
    // Target: 6 February 2027, 12:00 AM IST (Asia/Kolkata, UTC+05:30)
    countdownTargetISO: '2027-02-06T00:00:00+05:30',
    countdownTimeZone: 'Asia/Kolkata',
    countdownTimezoneNote: 'Counting down to 6 February 2027, 12:00 AM IST (Asia/Kolkata).',
    unstopUrl: 'https://unstop.com/',
    registrationLabel: 'Register Now',
    registrationStatus: 'Registrations Open on Unstop',
  },

  navigation: [
    { label: 'Home', href: '#home' },
    { label: 'About', href: '#about' },
    { label: 'Tracks', href: '#domains' },
    { label: 'Timeline', href: '#timeline' },
    { label: 'Prizes', href: '#prizes' },
    { label: 'Sponsors', href: '#sponsors' },
    { label: 'FAQs', href: '#faqs' },
    { label: 'Contact', href: '#contact' },
  ],

  about: {
    // "Cover Story" magazine presentation of the About section
    publication: 'THE LEONIDA TIMES',
    editionLine: 'VOL. 01 · SPECIAL EDITION',
    cover: {
      label: 'The Cover Story',
      hook: 'WANTED',
      headline: 'The Next Generation of Game Changers', // full headline: "WANTED: THE NEXT GENERATION OF GAME CHANGERS"
      teaser: 'Creativity Is on the Loose.',
    },
    heading: 'Where Ideas Turn Into Working Prototypes',
    introduction:
      'HACKQUINOX is our flagship student-led hackathon designed to foster hands-on engineering, collaborative problem solving, and rapid prototyping. Over an intense 24-hour offline sprint, teams collaborate with mentors to take concepts from ideation to live demonstration.',
    theme: {
      title: 'Innovation Through Emerging Tech',
      description:
        'Focused on building practical, ethical, and scalable software and hardware solutions across artificial intelligence, cybersecurity, modern web platforms, and open-ended social impact.',
    },
    objectives: [
      'Encourage multidisciplinary teamwork across engineering, design, and product thinking.',
      'Bridge classroom theory with production-minded prototyping under real-world constraints.',
      'Connect student builders with industry mentors, technical reviewers, and peer communities.',
    ],
    organizer: {
      college: 'Fr. Conceicao Rodrigues Institute of Technology, Vashi, Navi Mumbai.',
      committee: '[Organizing Technical Committee / Student Club Name TBD]',
      department: '[Host Department / Innovation Cell TBD]',
    },
    highlights: [
      { label: 'Hackathon Format', value: '24 Hours', detail: 'Continuous offline build sprint' },
      { label: 'Innovation Tracks', value: '4 Domains', detail: 'AI/ML, Security, Web & Open' },
      { label: 'Mentorship', value: '1-on-1 Reviews', detail: 'Guidance from domain mentors' },
      { label: 'Evaluation', value: 'Live Demo', detail: 'Pitch to an expert judging panel' },
    ],
  },

  domains: [
    {
      id: 'ai-ml',
      icon: 'Brain',
      tag: 'Track 01',
      title: 'AI / Machine Learning',
      shortDescription:
        'Build intelligent systems leveraging machine learning, natural language processing, computer vision, or predictive analytics.',
      focusAreas: [
        'Applied generative AI and multimodal workflows',
        'Predictive modeling for healthcare, education, or sustainability',
        'Edge AI and resource-efficient inference solutions',
      ],
      problemStatementNote: 'Official track problem statements will be released prior to Round 1.',
    },
    {
      id: 'cybersecurity',
      icon: 'ShieldCheck',
      tag: 'Track 02',
      title: 'Cybersecurity',
      shortDescription:
        'Design defensive tools, privacy-preserving architectures, threat detection utilities, and secure-by-design applications.',
      focusAreas: [
        'Automated vulnerability scanning and anomaly detection',
        'Privacy-first identity, authentication, and data protection',
        'Phishing prevention and digital safety utilities',
      ],
      problemStatementNote: 'Official track problem statements will be released prior to Round 1.',
    },
    {
      id: 'web-dev',
      icon: 'Globe',
      tag: 'Track 03',
      title: 'Web Development',
      shortDescription:
        'Craft fast, accessible, and scalable full-stack web applications that solve everyday workflows with modern engineering.',
      focusAreas: [
        'Collaborative web platforms and real-time productivity tools',
        'Accessible civic-tech and campus utility applications',
        'Developer tooling, dashboards, and resilient cloud-native web apps',
      ],
      problemStatementNote: 'Official track problem statements will be released prior to Round 1.',
    },
    {
      id: 'open-innovation',
      icon: 'Sparkles',
      tag: 'Track 04',
      title: 'Open Innovation',
      shortDescription:
        'Pitch and build unconventional ideas that cross disciplines—from IoT and FinTech to EdTech, climate, and accessibility.',
      focusAreas: [
        'Cross-domain solutions combining hardware, software, or data',
        'Community-focused projects addressing local or global challenges',
        'Original concepts that do not fit inside a single traditional track',
      ],
      problemStatementNote: 'Teams may propose their own original problem statement for this track.',
    },
  ],

  // Three-region interactive map data preserving existing round details without inventing dates.
  timelineRegions: [
    {
      id: 'ambrosia',
      regionName: 'Ambrosia',
      regionSubtitle: 'Inland Groves & Launching Point',
      roundLabel: 'Round 1',
      title: 'Registration & PPT Submission',
      date: 'Date TBD',
      accent: '#FF806F',
      // Pixel position on /public/map/leonida-2619.* (2619 × 3649)
      mapCoords: { x: 1463, y: 1328 },
      description:
        'Begin the journey by forming your team, selecting your preferred domain track, and submitting your solution proposal deck for shortlisting.',
      activities: [
        'Complete online team registration before the announced deadline.',
        'Submit your Round 1 PPT outlining the problem, technical architecture, and implementation plan.',
        'Shortlisting evaluation by the screening panel.',
      ],
      requirements: 'Valid student IDs, team roster, and structured proposal deck.',
    },
    {
      id: 'leonida-keys',
      regionName: 'Leonida Keys',
      regionSubtitle: 'Coastal Causeway & Island Archipelago',
      roundLabel: 'Round 2',
      title: '24-Hour Offline Hackathon',
      date: '6th February 2027',
      accent: '#48D9D0',
      mapCoords: { x: 1534, y: 3086 },
      description:
        'Shortlisted teams arrive on campus for an intensive 24-hour offline sprint—turning architectures into working prototypes alongside domain mentors.',
      activities: [
        'On-campus check-in, team verification, and opening briefing.',
        '24 hours of continuous engineering, design, and rapid prototyping.',
        'Scheduled 1-on-1 mentorship checkpoints and mid-sprint reviews.',
      ],
      requirements: 'Laptops, chargers, college photo ID, and prototype dependencies.',
    },
    {
      id: 'vice-city',
      regionName: 'Vice City',
      regionSubtitle: 'Neon Waterfront Metropolis',
      roundLabel: 'Round 3 / Final',
      title: 'Final Evaluation, Results & Prize Distribution',
      date: '7th February 2027',
      accent: '#FF4FA3',
      mapCoords: { x: 1758, y: 1908 },
      description:
        'Present a live demonstration of your working product before the expert judging panel, followed by winner announcements and closing awards.',
      activities: [
        'Live prototype demonstrations and Q&A with the judging panel.',
        'Evaluation across innovation, technical execution, usability, and impact.',
        'Results announcement, special category awards, and prize distribution.',
      ],
      requirements: 'Working live demo, code repository, and concise final pitch.',
    },
  ],

  prizes: {
    tiers: [
      {
        rank: 'First Prize',
        position: '01 • Grand Winner',
        tierLevel: 'primary',
        amountPlaceholder: 'Cash Prize Pool (TBD)',
        perks: [
          'Winner Trophy & Official Merit Certificates',
          'Exclusive Hackathon Goodies & Swag Kit',
          'Featured Spotlight & Partner Perks (TBD)',
        ],
      },
      {
        rank: 'Second Prize',
        position: '02 • First Runner-Up',
        tierLevel: 'secondary',
        amountPlaceholder: 'Cash Prize Pool (TBD)',
        perks: [
          'Runner-Up Trophy & Official Merit Certificates',
          'Hackathon Goodies & Swag Kit',
          'Partner Credits & Recognition (TBD)',
        ],
      },
      {
        rank: 'Third Prize',
        position: '03 • Second Runner-Up',
        tierLevel: 'tertiary',
        amountPlaceholder: 'Cash Prize Pool (TBD)',
        perks: [
          'Second Runner-Up Trophy & Merit Certificates',
          'Hackathon Goodies & Swag Kit',
          'Community Recognition & Perks (TBD)',
        ],
      },
    ],
    specialAwards: [
      {
        title: 'Best Innovation Award',
        detail: 'Award details & goodies (TBD)',
      },
      {
        title: 'Best UI / UX Design',
        detail: 'Award details & goodies (TBD)',
      },
      {
        title: 'All Finalists',
        detail: 'Official Participation Certificates & Event Swag',
      },
    ],
  },

  sponsors: [
    {
      category: 'Title Sponsors',
      description: 'Premier partners powering the flagship hackathon experience.',
      gridCols: 'grid-cols-1 sm:grid-cols-2 max-w-3xl mx-auto',
      items: [
        { name: 'Title Sponsor 01', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Title Sponsor 02', slot: 'Logo Placeholder', imageUrl: null },
      ],
    },
    {
      category: 'Technical Sponsors',
      description: 'Infrastructure, developer tools, and technical mentorship support.',
      gridCols: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
      items: [
        { name: 'Technical Sponsor 01', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Technical Sponsor 02', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Technical Sponsor 03', slot: 'Logo Placeholder', imageUrl: null },
      ],
    },
    {
      category: 'Community Sponsors',
      description: 'Student developer clubs and regional tech communities.',
      gridCols: 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
      items: [
        { name: 'Community Sponsor 01', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Community Sponsor 02', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Community Sponsor 03', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Community Sponsor 04', slot: 'Logo Placeholder', imageUrl: null },
      ],
    },
    {
      category: 'Media Partners',
      description: 'Outreach, coverage, and digital media collaborators.',
      gridCols: 'grid-cols-1 sm:grid-cols-3 max-w-4xl mx-auto',
      items: [
        { name: 'Media Partner 01', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Media Partner 02', slot: 'Logo Placeholder', imageUrl: null },
        { name: 'Media Partner 03', slot: 'Logo Placeholder', imageUrl: null },
      ],
    },
  ],

  faqs: [
    {
      question: 'Who can participate?',
      answer:
        'Undergraduate and postgraduate students from recognized colleges and universities are eligible to participate. Specific eligibility criteria and ID verification guidelines will be confirmed in the official rulebook.',
    },
    {
      question: 'What is the team size?',
      answer:
        'Teams typically consist of 2 to 4 members (exact minimum and maximum team size will be finalized once registrations open). Cross-department or cross-college team rules will be shared in the registration guidelines.',
    },
    {
      question: 'Is there a registration fee?',
      answer:
        'Registration fee details are currently to be announced (TBD). Any applicable fee for shortlisted offline finalists—if any—will be clearly communicated prior to Round 1 submission.',
    },
    {
      question: 'What should participants bring?',
      answer:
        'Participants should bring their own laptops, chargers, extension cords if needed, valid college photo ID cards, and any personal hardware components required for their prototype.',
    },
    {
      question: 'Will food and accommodation be provided?',
      answer:
        'Basic refreshments, meals during the 24-hour offline sprint, and designated resting areas at the venue are planned for shortlisted participants. Complete logistics and accommodation details will be shared with selected teams.',
    },
  ],

  contact: {
    // WHEN uses event.dates
    venue: 'Fr. C. Rodrigues Institute of Technology (FCRIT), Vashi, Navi Mumbai',
    mapsUrl: 'https://maps.app.goo.gl/GhGbEJR2wco1eZAY8',
    organisedBy: 'CSI Computer & AWS',
    crewHeading: 'Call The Crew',
    crew: [
      { role: 'President — CSI', name: 'Adrika Tiwari', phone: '+91 7020629441', tel: '+917020629441' },
      { role: 'President — AWS', name: 'Aditya Gupta', phone: '+91 9356890773', tel: '+919356890773' },
      { role: 'Vice-President — CSI', name: 'Preksha Pethakar', phone: '+91 9112776666', tel: '+919112776666' },
      { role: 'Chairperson — AWS', name: 'Ayush Makade', phone: '+91 8806694097', tel: '+918806694097' },
    ],
  },

  footer: {
    copyright: '© 2027 HACKQUINOX — Fr. Conceicao Rodrigues Institute of Technology, Vashi, Navi Mumbai. All rights reserved.',
    tagline: 'The Road to Vice City • Engineered for builders, innovators, and future technologists.',
  },
}
