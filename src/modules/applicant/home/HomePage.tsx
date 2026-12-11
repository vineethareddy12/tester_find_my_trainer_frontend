import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownRight, ArrowRight, ArrowUpRight, Building2, CalendarCheck, Check, Code2, Play, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Badge, LoadingSkeleton, TrainerCard } from '../../../shared/components';
import { useAuthStore } from '../../../shared/stores/authStore';
import { publicApi } from '../../public/services/publicApi';

const steps = [
  { title: 'Find your fit', text: 'Search by skill or training mode, then compare verified trainer profiles.' },
  { title: 'Watch them teach', text: 'Play a reviewed skill demo before deciding who you want to learn from.' },
  { title: 'Agree the details', text: 'Send a request. Our team coordinates the time and fee before you confirm.' },
];

export const HomePage: React.FC = () => {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const [query, setQuery] = useState('');
  const [skillId, setSkillId] = useState('');
  const [mode, setMode] = useState('');
  const { data: categories = [] } = useQuery({ queryKey: ['public-skills-home'], queryFn: publicApi.listSkills });
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['public-featured-trainers'], queryFn: () => publicApi.listTrainers({ limit: 3, sort: 'relevance' }),
  });
  useEffect(() => {
    if (hash === '#team-training') document.getElementById('team-training')?.scrollIntoView({ block: 'start' });
  }, [hash]);

  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (skillId) params.set('skillId', skillId);
    if (mode) params.set('trainingMode', mode);
    const directory = user?.roles.includes('APPLICANT') ? '/applicant/find-trainers' : '/trainers';
    navigate(params.size ? directory + '?' + params.toString() : directory);
  };

  return (
    <div className="fmt-home">
      <section className="fmt-hero">
        <div className="fmt-wrap">
          <div className="fmt-hero-grid">
            <div className="fmt-hero-copy">
              <span className="fmt-eyebrow"><span className="fmt-signal" /> THE VERIFIED TRAINER MARKETPLACE</span>
              <h1>Learn from<br className="fmt-hero-break" /> people who <em>do.</em></h1>
              <p>Find a verified tech trainer, see how they teach, and book the right session for you or your team.</p>
              <div className="fmt-actions">
                <Link className="fmt-button" to="/trainers">Find a trainer <ArrowUpRight size={18} /></Link>
                <Link className="fmt-button fmt-button-outline" to="/demos"><Play size={16} /> Watch skill demos</Link>
              </div>
              <div className="fmt-hero-proof"><ShieldCheck size={17} /><span>Verified profiles</span><i /><span>No commitment to browse</span></div>
            </div>
            <div className="fmt-hero-art">
              <img src="/images/trainer-marketplace-blue-hero.jpg" alt="A mentor explaining an idea during a hands-on training session" fetchPriority="high" width="1200" height="900" />
              <div className="fmt-art-label"><span>01</span> LEARN BY DOING</div>
              <Link to="/demos" className="fmt-art-action">
                <span className="fmt-art-play"><Play size={17} fill="currentColor" /></span>
                <span><strong>See how they teach</strong><small>Browse approved skill demos</small></span>
                <ArrowUpRight size={17} className="fmt-art-arrow" />
              </Link>
            </div>
          </div>
          <form onSubmit={search} className="fmt-search">
            <div className="fmt-search-field fmt-search-keyword">
              <Search size={19} aria-hidden="true" />
              <div><label htmlFor="home-search-input">Search skill or trainer</label>
                <input id="home-search-input" value={query} onChange={e => setQuery(e.target.value)} placeholder="Try SQL, React, or Python" /></div>
            </div>
            <div className="fmt-search-field"><div><label htmlFor="home-search-skill">Skill</label>
              <select id="home-search-skill" value={skillId} onChange={e => setSkillId(e.target.value)}>
                <option value="">All skills</option>
                {categories.flatMap(category => category.skills).map(skill => <option key={skill.id} value={skill.id}>{skill.name}</option>)}
              </select></div>
            </div>
            <div className="fmt-search-field"><div><label htmlFor="home-search-mode">Training mode</label>
              <select id="home-search-mode" value={mode} onChange={e => setMode(e.target.value)}>
                <option value="">Any mode</option><option value="ONLINE">Online</option><option value="OFFLINE">In person</option>
              </select></div>
            </div>
            <button type="submit" className="fmt-button">Search Trainers <ArrowRight size={17} /></button>
          </form>
        </div>
      </section>

      <div className="fmt-proof-strip">
        <div className="fmt-wrap">
          <span><ShieldCheck size={19} /> Verified industry trainers</span>
          <span><Play size={18} /> Watch before you book</span>
          <span><CalendarCheck size={19} /> Admin-coordinated scheduling</span>
        </div>
      </div>

      {categories.length > 0 && (
        <section className="fmt-section fmt-wrap">
          <div className="fmt-section-header">
            <div><p className="fmt-kicker">START WITH A SKILL</p><h2>Pick your next deep dive.</h2></div>
            <Link className="fmt-text-link" to="/trainers">Explore all skills <ArrowUpRight size={17} /></Link>
          </div>
          <div className="fmt-category-grid">
            {categories.slice(0, 6).map((category, index) => (
              <Link key={category.id} className="fmt-category" to={'/trainers?categoryId=' + category.id}>
                <span className="fmt-category-index">{String(index + 1).padStart(2, '0')}</span>
                <ArrowUpRight className="fmt-category-arrow" size={18} aria-hidden="true" />
                <h3>{category.name}</h3>
                <div className="flex flex-wrap gap-1.5">{category.skills.slice(0, 3).map(skill => <Badge key={skill.id} variant="neutral">{skill.name}</Badge>)}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="fmt-featured">
        <div className="fmt-section fmt-wrap">
          <div className="fmt-section-header">
            <div><p className="fmt-kicker">MEET THE TRAINERS</p><h2>Good teachers make the difference.</h2></div>
            <Link className="fmt-text-link" to="/trainers">See the directory <ArrowUpRight size={17} /></Link>
          </div>
          {isLoading ? <LoadingSkeleton variant="card" rows={3} /> : isError ? (
            <div className="fmt-category"><p>We couldn’t load trainer profiles.</p><button className="fmt-text-link" type="button" onClick={() => refetch()}>Try again</button></div>
          ) : data?.items.length ? (
            <div className="fmt-featured-grid">
              {data.items.map(trainer => <TrainerCard publicCard key={trainer.id} name={trainer.fullName}
                headline={trainer.headline ?? 'Verified Trainer'} photoUrl={trainer.photoUrl} experienceYears={trainer.experienceYears}
                skills={trainer.skills.map(skill => skill.name)} modesLabel={trainer.modes.join(' & ') || 'By arrangement'}
                location={trainer.offlineCities[0] || trainer.city || undefined} languages={trainer.languages}
                rating={trainer.rating ?? undefined} reviewCount={trainer.reviewCount} currency={trainer.currency}
                hasApprovedDemo={trainer.hasApprovedDemo}
                onViewProfile={() => navigate('/trainers/' + trainer.id)}
                onRequestBooking={() => navigate('/trainers/' + trainer.id + '?book=1')} />)}
            </div>
          ) : <div className="fmt-category"><p>New trainers are completing verification.</p><Link to="/register" className="fmt-text-link">Apply as a trainer <ArrowRight size={16} /></Link></div>}
        </div>
      </section>

      <section className="fmt-section fmt-wrap">
        <div className="fmt-method">
          <div className="fmt-method-media">
            <img src="/images/mentorship-online.jpg" alt="A learner taking part in an online mentoring session" loading="lazy" />
            <span><Code2 size={16} /> SKILLS YOU CAN PUT TO WORK</span>
          </div>
          <div className="fmt-method-copy">
            <p className="fmt-kicker">HOW IT WORKS</p><h2>Know what you’re booking.</h2>
            <ol>{steps.map((step, index) => <li key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol>
            <Link className="fmt-text-link" to="/demos">Start with a demo <ArrowUpRight size={17} /></Link>
          </div>
        </div>
      </section>

      <section className="fmt-wrap fmt-team-section" id="team-training">
        <div className="fmt-team">
          <div>
            <p className="fmt-kicker"><Building2 size={16} /> FOR TEAMS</p>
            <h2>Training for your team?</h2>
            <p>Tell us what your team needs to learn and how many people will attend. We’ll help find a trainer and coordinate the schedule and fee.</p>
            <div className="fmt-actions"><Link className="fmt-button fmt-button-white" to="/contact?type=team">Request Team Training <ArrowUpRight size={18} /></Link></div>
            <small><Check size={15} /> No account needed</small>
          </div>
          <img src="/images/corporate-cohort.jpg" alt="Colleagues working together in a technical training session" loading="lazy" />
        </div>
      </section>
      <section className="fmt-wrap fmt-home-help">
        <Sparkles size={19} aria-hidden="true" /><p>Not sure where to start?</p><Link className="fmt-text-link" to="/faq">Read the FAQ <ArrowDownRight size={17} /></Link>
      </section>
    </div>
  );
};
