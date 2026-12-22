/* Question sets for the six-monthly feedback cycle.
   Text is taken verbatim from "Six-monthly Feedback Surveys - Support at Home (Revised)".
   `outcome` is the Aged Care Quality Standards mapping. It is internal-only: it is never
   rendered to the respondent, but it is attached to every answer in the submission payload
   so results can be reported by Standard and Outcome. */

const ORG = {
  name: 'EnableU',
  cycle: 'Six-monthly feedback'
};

const SCALE = [
  { value: 1, label: 'Strongly disagree' },
  { value: 2, label: 'Disagree' },
  { value: 3, label: 'Neutral' },
  { value: 4, label: 'Agree' },
  { value: 5, label: 'Strongly agree' }
];

const NA = { value: 'na', label: 'Not applicable / don’t know' };

const SURVEYS = {
  client: {
    key: 'client',
    title: 'Client Care Experience Survey',
    audience: 'Client',
    intro: 'We want to understand your experience of the care and services you receive. Your feedback helps us understand what we are doing well and where we can improve. There are no right or wrong answers, and your answers will not affect the care you receive.',
    completedBy: {
      legend: 'This survey was completed by',
      options: [
        { value: 'self', label: 'Me' },
        { value: 'representative', label: 'A family member or representative helping me' }
      ]
    },
    commentPrompt: 'Is there anything else you would like to tell us? This could be something we do well, or something we could do better.',
    questions: [
      { text: 'Workers know my background, culture and preferences, and use them in the way they support me.', outcome: 'S1 – 1.1' },
      { text: 'I am treated with kindness and respect, and my privacy is protected.', outcome: 'S1 – 1.2' },
      { text: 'I am supported to make my own choices, including taking reasonable risks that matter to me.', outcome: 'S1 – 1.3' },
      { text: 'I understand the services and fees in my agreement, and any changes are explained to me before they happen.', outcome: 'S1 – 1.4' },
      { text: 'My care plan reflects my goals and needs, and it is reviewed with me.', outcome: 'S3 – 3.1' },
      { text: 'Workers explain what they are doing and ask my permission before providing care.', outcome: 'S3 – 3.3' },
      { text: 'Workers communicate with me in a way I can understand.', outcome: 'S3 – 3.3' },
      { text: 'Workers arrive when expected, and I am told about any changes to my visits.', outcome: 'S3 – 3.2' },
      { text: 'When I see other health providers (for example my GP), the organisation works with them and shares the right information.', outcome: 'S3 – 3.4' },
      { text: 'Workers practise good hygiene when they visit.', outcome: 'S4 – 4.2' },
      { text: 'I feel safe from abuse, neglect and discrimination.', outcome: 'S2 – 2.2 / 2.5' },
      { text: 'I know how to make a complaint, and I feel comfortable doing so without it affecting my care.', outcome: 'S2 – 2.6' },
      { text: 'When something goes wrong, the organisation tells me openly and explains what it is doing about it.', outcome: 'S2 – 2.5 / 2.6' },
      { text: 'I am asked for my feedback, and I am told about changes made as a result.', outcome: 'S2 – 2.1 / 2.3' },
      { text: 'If I receive nursing or clinical care, it is provided safely and meets my health needs.', outcome: 'S5 – 5.4 / 5.5' },
      { text: 'Overall, the care and services I receive support my quality of life.', outcome: 'S1 – 1.3' }
    ]
  },

  nok: {
    key: 'nok',
    title: 'Family and Representative Care Experience Survey',
    audience: 'Next of kin',
    intro: 'We value feedback from family members, representatives and nominated contacts who support a person receiving our care. Please answer based on your own experience and observations. Choose N/A where you do not have enough information to answer.',
    completedBy: null,
    commentPrompt: 'Is there anything else you would like to tell us? This could be something we do well, or something we could do better for your family member.',
    questions: [
      { text: 'Workers understand my family member’s background, culture and preferences, and use them in their care.', outcome: 'S1 – 1.1' },
      { text: 'My family member is treated with kindness and respect, and their privacy is protected.', outcome: 'S1 – 1.2' },
      { text: 'My family member is supported to make their own choices, including reasonable risks that matter to them.', outcome: 'S1 – 1.3' },
      { text: 'Services and fees are clearly explained, and any changes are discussed before they happen.', outcome: 'S1 – 1.4' },
      { text: 'My family member’s care plan reflects their goals and needs, and reviews involve them (and me, where appropriate).', outcome: 'S3 – 3.1' },
      { text: 'Workers explain care in a way my family member understands and seek consent (from them, or from me where I am authorised).', outcome: 'S3 – 3.3' },
      { text: 'Workers support my family member’s communication needs (for example language, hearing or vision).', outcome: 'S3 – 3.3' },
      { text: 'Workers are reliable: they attend as scheduled, complete the agreed tasks, and we are told about any changes.', outcome: 'S3 – 3.2' },
      { text: 'The organisation coordinates well with my family member’s other health providers (for example GP, hospital, allied health).', outcome: 'S3 – 3.4' },
      { text: 'Workers practise good hygiene during visits.', outcome: 'S4 – 4.2' },
      { text: 'I am confident the organisation protects my family member from abuse, neglect and discrimination.', outcome: 'S2 – 2.2 / 2.5' },
      { text: 'I know how to raise a concern or complaint, and I feel comfortable doing so.', outcome: 'S2 – 2.6' },
      { text: 'When something goes wrong, the organisation tells us openly and explains what it is doing about it.', outcome: 'S2 – 2.5 / 2.6' },
      { text: 'With my family member’s consent, I am kept informed and my input is welcomed.', outcome: 'S2 – 2.1 / S3 – 3.3' },
      { text: 'If my family member receives nursing or clinical care, I am confident it is safe and meets their health needs.', outcome: 'S5 – 5.4 / 5.5' },
      { text: 'Overall, I am satisfied with the quality of care and support my family member receives.', outcome: 'S1 – 1.3' }
    ]
  },

  worker: {
    key: 'worker',
    title: 'Workforce Quality and Safety Survey',
    audience: 'Worker',
    intro: 'This survey helps us understand whether you have the information, training, resources and support you need to provide safe, high-quality and person-centred care. Please answer honestly based on your experience. Responses are confidential and are used to identify improvements.',
    completedBy: null,
    commentPrompt: 'Is there anything else you would like to tell us? This could be something the organisation does well, or something that would help you provide safer or better care.',
    questions: [
      { text: 'I have the training I need to provide person-centred and culturally safe care.', outcome: 'S2 – 2.9 / S1 – 1.1' },
      { text: 'Before I start with a client, I receive the information I need (needs, preferences, risks, equipment and care instructions).', outcome: 'S3 – 3.1 / 3.3' },
      { text: 'I have the support and resources to communicate with clients who have language, hearing or vision needs.', outcome: 'S3 – 3.3' },
      { text: 'The organisation supports me to respect clients’ choices, independence and dignity of risk.', outcome: 'S1 – 1.3' },
      { text: 'I have the time, space and resources to protect clients’ privacy and dignity during care.', outcome: 'S1 – 1.2' },
      { text: 'I know what to do and who to contact if a client’s condition changes or I am worried about their safety.', outcome: 'S3 – 3.3' },
      { text: 'I know how to recognise and report abuse, neglect or an incident, and when I do, the organisation responds and keeps me informed.', outcome: 'S2 – 2.5' },
      { text: 'I have the training and appropriate resources to prevent infection when working in clients’ homes.', outcome: 'S4 – 4.2' },
      { text: 'I have the equipment, information and support to work safely in clients’ homes, including when working alone.', outcome: 'S4 – 4.1' },
      { text: 'I know what to do in an emergency (for example a client fall, no answer at the door, or a natural disaster).', outcome: 'S2 – 2.10' },
      { text: 'Rosters and shift information are accurate and provided in time for me to prepare.', outcome: 'S2 – 2.8' },
      { text: 'Documentation, timekeeping and travel claim systems are easy to use, and problems are fixed quickly.', outcome: 'S2 – 2.7' },
      { text: 'I receive supervision and feedback that help me do my job well.', outcome: 'S2 – 2.9' },
      { text: 'I can raise concerns or give feedback without fear of negative consequences.', outcome: 'S2 – 2.2 / 2.6' },
      { text: 'I see improvements made as a result of staff feedback, client feedback and incident reviews.', outcome: 'S2 – 2.3' },
      { text: 'My workload is reasonable, and the organisation supports my wellbeing.', outcome: 'S2 – 2.9' }
    ]
  }
};

const RELATIONSHIPS = [
  { value: 'client', label: 'Client', hint: 'I receive care and services.', survey: 'client' },
  { value: 'nok',    label: 'Next of kin', hint: 'I am a family member, representative or nominated contact.', survey: 'nok' },
  { value: 'worker', label: 'Worker', hint: 'I work for the organisation.', survey: 'worker' }
];
