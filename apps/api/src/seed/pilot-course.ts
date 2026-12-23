// Phase 4 pilot course. Created once as a DRAFT so staff can review, edit and publish it in Admin > Courses.
// The seed never overwrites it after that. Text only, so the whole course stays well under 500 KB.

export const PILOT_COURSE = {
  slug: 'spot-a-fake-opportunity',
  title: 'Spot a fake opportunity',
  summary: 'Five short lessons on how fake jobs and scholarships work, the warning signs, and what to do if someone targets you.',
  description:
    '<p>Fake job and scholarship offers waste time, money and hope. This short course shows you how they work and how to check an offer before you apply. It takes about 25 minutes, works on a slow connection, and ends with a short quiz.</p><p>Pass the quiz to get a certificate you can share and that anyone can check on our Verify page.</p>',
  level: 'beginner',
  accessLevel: 'explorer',
  estimatedMinutes: 25,
  // [FOUNDER TO CONFIRM] CPD minutes and pass mark (see docs/DECISIONS-OPEN.md A-24).
  cpdMinutes: 30,
  passMark: 70,
  pillarSlug: 'opportunities',
  lessons: [
    {
      title: 'How fake offers reach people',
      minutes: 4,
      body: `<p>Most fake offers look like a lucky break. They arrive when you are hoping for good news, and they are written to make you act before you think.</p>
<h2>Where they come from</h2>
<ul>
<li>Messages on WhatsApp, Telegram or SMS from numbers you do not know.</li>
<li>Posts in social media groups that are forwarded many times.</li>
<li>Emails that use the name or logo of a real company, university or embassy.</li>
<li>Websites that copy a real organisation but use a slightly different address.</li>
</ul>
<h2>What they want</h2>
<p>Almost every fake offer wants one of three things: your money, your personal details (ID number, bank or mobile money details, passwords), or your free work.</p>
<h2>Why they work</h2>
<p>They use pressure ("only three places left"), flattery ("you have been specially selected") and secrecy ("do not share this with anyone"). A real employer or scholarship gives you time to read, ask questions and check.</p>
<p><strong>Remember:</strong> if you did not apply for something, be careful when someone says you have won it.</p>`,
    },
    {
      title: 'Red flags in a listing',
      minutes: 5,
      body: `<p>You do not need to be an expert to spot most fakes. Look for these warning signs. One sign is a reason to slow down; two or more is a reason to stop.</p>
<h2>Warning signs</h2>
<ul>
<li><strong>A fee to apply, to process, to train or to "secure your place".</strong> Real employers and scholarships do not charge you to apply.</li>
<li><strong>Pay that is far too high</strong> for the work described, or for someone with no experience.</li>
<li><strong>No interview</strong>, or an interview only by chat.</li>
<li><strong>A personal email address</strong> (for example a free webmail address) for a large company or government body.</li>
<li><strong>Spelling and grammar mistakes</strong> in a message from an organisation that should write carefully.</li>
<li><strong>A deadline of hours, not days</strong>, with pressure to decide now.</li>
<li><strong>Requests for your ID, bank or mobile money details</strong> before you have a written offer.</li>
<li><strong>Short links</strong> that hide where they lead.</li>
</ul>
<h2>On AGI Connect</h2>
<p>Every listing on AGI Connect is checked by a person before it appears, and shows who checked it and when. Even so, if something looks wrong to you, use <em>Report this listing</em> on the listing page so we can look again.</p>`,
    },
    {
      title: 'How to check an organisation',
      minutes: 6,
      body: `<p>Before you send documents or accept an offer, take ten minutes to check that the organisation is real and that the offer really comes from it.</p>
<h2>Five checks</h2>
<ol>
<li><strong>Find the official website yourself.</strong> Search for the organisation's name and open its own website. Do not trust a link in the message.</li>
<li><strong>Look for the opportunity on that website.</strong> Real jobs and scholarships are usually listed on the organisation's own careers or scholarships page.</li>
<li><strong>Compare the contact details.</strong> The email address and phone number in the message should match the ones on the official website.</li>
<li><strong>Contact the organisation directly</strong> using the details from its official website, and ask whether the offer is real.</li>
<li><strong>Ask someone you trust</strong>: a lecturer, a mentor, a career office or the AGI team.</li>
</ol>
<h2>Check the web address carefully</h2>
<p>Fake websites often change one letter, add a word, or use a different ending. Read the address slowly before you type any details.</p>
<p><strong>Tip:</strong> keep screenshots of the offer and of every message. They help you, and they help others if you report it.</p>`,
    },
    {
      title: 'Never pay to apply',
      minutes: 4,
      body: `<p>This is the most important rule in this course: <strong>a real job or scholarship never asks you to pay to apply.</strong></p>
<h2>Fees come in many names</h2>
<p>Scammers rarely say "pay us". They use words that sound official:</p>
<ul>
<li>application, registration or processing fee</li>
<li>training, uniform or equipment fee</li>
<li>visa, ticket or "travel arrangement" fee paid to them</li>
<li>a "refundable deposit" or "insurance"</li>
</ul>
<p>The amount is often small at first, then grows: once you have paid once, a second and third fee follow.</p>
<h2>Mobile money and urgent requests</h2>
<p>Be very careful with any request to send mobile money to a personal number, even a small amount, and even if the person says it will be refunded. Never share your mobile money PIN or a confirmation code with anyone.</p>
<h2>What real costs look like</h2>
<p>Some legitimate steps do cost money, for example an official test or a visa paid to an embassy. Those are paid to the official body, on its official website or office, never to the person who sent you the offer.</p>`,
    },
    {
      title: 'If someone targets you',
      minutes: 4,
      body: `<p>Anyone can be targeted. If it happens to you, there is no shame in it, and acting quickly can protect you and others.</p>
<h2>If you have not paid or shared details</h2>
<ul>
<li>Stop replying. Do not click any more links.</li>
<li>Keep screenshots of the messages and the offer.</li>
<li>If the offer is on AGI Connect, use <em>Report this listing</em>. If it is somewhere else, tell us through the Contact page so we can warn other members.</li>
</ul>
<h2>If you have paid or shared details</h2>
<ul>
<li>Contact your mobile money provider or bank straight away and ask whether the payment can be stopped.</li>
<li>Change any password you shared, and turn on two-step sign-in where you can.</li>
<li>Report it to the police. Keep the screenshots, phone numbers and any payment receipts: they help an investigation.</li>
</ul>
<h2>Help others</h2>
<p>Share what you learned with friends and classmates. Fake offers spread through the same groups and chats, and so can the warnings.</p>`,
    },
  ],
  questions: [
    {
      prompt: 'A message says you have been selected for a job you did not apply for, and asks for a small fee to process your contract. What should you do?',
      options: ['Pay quickly so you do not lose the place', 'Do not pay, and check the organisation through its official website', 'Send your ID so they can confirm who you are'],
      correctIndex: 1,
      explanation: 'Real employers do not charge you to apply or to process a contract. Check the organisation yourself before you reply.',
    },
    {
      prompt: 'Which of these is a warning sign in a job listing?',
      options: ['A clear job description and an interview', 'A deadline of a few weeks', 'A large company using a free personal email address'],
      correctIndex: 2,
      explanation: 'Large organisations usually write from their own email domain. A personal email address for a big company is a reason to check more.',
    },
    {
      prompt: 'What is the safest way to find an organisation\'s real website?',
      options: ['Click the link in the message', 'Search for the organisation\'s name yourself and open its own site', 'Ask the person who sent the offer for another link'],
      correctIndex: 1,
      explanation: 'Links in messages can lead to copies of real websites. Find the site yourself.',
    },
    {
      prompt: 'Someone asks for your mobile money PIN to send you a scholarship grant. What do you do?',
      options: ['Never share your PIN with anyone', 'Share it, because they need it to pay you', 'Share only half of it'],
      correctIndex: 0,
      explanation: 'Nobody needs your PIN to send you money. Never share your PIN or confirmation codes.',
    },
    {
      prompt: 'Which payment can be legitimate?',
      options: ['A "refundable deposit" sent to a recruiter\'s personal number', 'A training fee paid to the person who offered you the job', 'An official test fee paid on the test provider\'s own website'],
      correctIndex: 2,
      explanation: 'Some real steps cost money, but they are paid to the official body, never to the person who sent you the offer.',
    },
    {
      prompt: 'A listing on AGI Connect looks wrong to you. What should you do?',
      options: ['Use "Report this listing" so the team can look again', 'Ignore it, because every listing is checked', 'Apply anyway and see what happens'],
      correctIndex: 0,
      explanation: 'Every listing is checked before it appears, but reports help us catch anything that changed or was missed.',
    },
    {
      prompt: 'You already sent money to a fake recruiter. What is the first thing to do?',
      options: ['Wait to see if they send the contract', 'Contact your mobile money provider or bank straight away', 'Send more money to speed things up'],
      correctIndex: 1,
      explanation: 'Acting quickly gives the best chance of stopping the payment and protecting your account.',
    },
    {
      prompt: 'Why do fake offers often say "only a few places left" or "decide today"?',
      options: ['Because real opportunities always close within hours', 'To pressure you into acting before you check', 'Because they are very popular'],
      correctIndex: 1,
      explanation: 'Pressure stops people from thinking and checking. Real employers give you time.',
    },
  ],
};
