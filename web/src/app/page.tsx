import Image from 'next/image';
import Link from 'next/link';
import {ArrowRight, ArrowUpRight, ChevronDown} from 'lucide-react';
import {Brand} from '@/components/brand';

const topics = [
  {title: 'Academics & examinations', description: 'Exam questions, attendance and academic procedures.'},
  {title: 'Fees & certificates', description: 'Payment queries and requests for college documents.'},
  {title: 'Life on campus', description: 'Hostel concerns, maintenance and campus events.'},
  {title: 'Placements & other questions', description: 'Find the right place to take your next question.'},
];

export default function Home() {
  return <div className="public-site">
    <header className="public-nav">
      <Brand/>
      <nav aria-label="Main navigation">
        <a href="#support">Find support</a>
        <a href="#questions">Common questions</a>
        <Link href="/login" className="button button-outline">Student sign in <ArrowUpRight size={17}/></Link>
      </nav>
    </header>
    <main id="main">
      <section className="campus-hero" aria-labelledby="home-title">
        <div className="campus-hero-copy">
          <h1 id="home-title">Campus support.<br/>A clearer path.</h1>
          <p>Questions about college shouldn’t mean another round of running around. Find guidance, reach the right department, and keep your requests together.</p>
          <div className="hero-actions">
            <Link href="/ask" className="button">Ask a question <ArrowRight size={18}/></Link>
            <Link href="/tickets" className="text-link">Track your request <ArrowUpRight size={17}/></Link>
          </div>
          <p className="hero-access">For students with an <strong>@rgmcet.edu.in</strong> email.</p>
        </div>
        <figure className="campus-portrait">
          <div className="campus-photo"><Image src="/images/rgmcet-garden.png" alt="The RGMCET courtyard, with its garden and central pavilion" fill priority sizes="(max-width: 760px) 100vw, 55vw"/></div>
          <figcaption><span>Our campus. Your starting point.</span><span>RGMCET, Nandyal</span></figcaption>
        </figure>
      </section>
      <section className="support-directory" id="support" aria-labelledby="support-title">
        <div className="directory-intro"><h2 id="support-title">Where do you{' '}<br/>want to begin?</h2><p>Start with what you need. You don’t have to know which department to ask.</p><Link href="/ask" className="text-link">Ask in your own words <ArrowRight size={17}/></Link></div>
        <div className="directory-list">{topics.map(topic => <Link href="/ask" className="directory-link" key={topic.title}><div><h3>{topic.title}</h3><p>{topic.description}</p></div><ArrowUpRight size={24}/></Link>)}</div>
      </section>
      <section className="support-explained" id="questions" aria-labelledby="questions-title">
        <div><h2 id="questions-title">A question is{' '}<br/>a good start.</h2><p>Here’s what to expect from CampusBridge.</p></div>
        <div className="public-questions">
          <details open><summary>What happens after I ask?<ChevronDown size={18}/></summary><p>Your question is saved as a private request. UiPath helps classify it, so you can receive reviewed sample guidance or continue with an invited department tester.</p></details>
          <details><summary>Can I return to my conversation?<ChevronDown size={18}/></summary><p>Yes. Sign in and open My requests to see saved answers, status updates and staff replies. You can add details when your request allows it.</p></details>
          <details><summary>Is this an official college service?<ChevronDown size={18}/></summary><p>Not yet. CampusBridge is an independent pilot using labelled sample policies and invited staff testers. It does not issue official documents or make college decisions.</p></details>
        </div>
      </section>
      <aside className="pilot-notice"><strong>A note before you begin</strong><p>This is an independent student-support pilot, not an official RGMCET service or an emergency channel. Please leave out passwords, payment credentials and identity documents.</p></aside>
    </main>
    <footer className="public-footer"><div><strong>CampusBridge AI</strong><span>A little clarity for campus life.</span></div><span>Built with UiPath Maestro · Independent pilot</span><a href="#home-title">Back to top ↑</a></footer>
  </div>;
}
