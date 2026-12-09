import React from 'react';
import { Leaf, Users, Globe2, MapPin, Flag, HeartHandshake, ArrowRight } from 'lucide-react';

const impactMetrics = [
  { id: 1, stat: '50,000+', label: 'Drivers Onboarded' },
  { id: 2, stat: '10,000+', label: 'Charging Points Mapped' },
  { id: 3, stat: '6', label: 'Indian Cities Live Today' },
  { id: 4, stat: '100%', label: 'Built in India, for the World' },
];

const values = [
  {
    icon: Flag,
    title: 'Made in India',
    description:
      'Built end-to-end in India — from the product design to the engineering — on India\'s richest EV charging dataset and its most diverse vehicle line-up.',
  },
  {
    icon: Globe2,
    title: 'Ready for the World',
    description:
      'Global from day one. Station search works anywhere on Earth, and the platform handles the connectors, tariffs and languages of every market we enter.',
  },
  {
    icon: HeartHandshake,
    title: 'Drivers First',
    description:
      'Every feature starts with one question: does this make an EV driver\'s day easier? Range you can trust, stations you can reach, costs in your currency.',
  },
  {
    icon: Leaf,
    title: 'Sustainability at Core',
    description:
      'Every charged kilometre is a cleaner one. We measure and celebrate the carbon our community saves versus petrol, trip by trip.',
  },
];

const story = [
  {
    step: '01',
    title: 'An Indian problem, seen firsthand',
    description:
      'EV adoption in India exploded — but finding a working, compatible charger remained a daily gamble. Plug & Power started as the fix: one reliable place to find, trust and plan every charge.',
  },
  {
    step: '02',
    title: 'Built on India, designed globally',
    description:
      'We mapped India first — Tata, MG, Mahindra, Ather, Ola and more — and engineered the platform to scale across borders, so the same experience works in any country.',
  },
  {
    step: '03',
    title: 'One platform, every journey',
    description:
      'Live station search, a range calculator tuned for Indian traffic and weather, and personal dashboards that turn charging history into insight.',
  },
];

export default function About() {
  return (
    <div className="bg-white pt-16">
      {/* Mission */}
      <div className="relative isolate overflow-hidden bg-gradient-to-b from-green-50/40">
        <div className="mx-auto max-w-7xl px-6 py-24 sm:py-32 lg:px-8">
          <div className="mx-auto max-w-2xl lg:mx-0 lg:max-w-xl">
            <h2 className="text-base font-semibold leading-8 text-green-600">Our Mission</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              Born in India. Charging the world's electric journey.
            </p>
            <p className="mt-6 text-lg leading-8 text-gray-600">
              Plug & Power is an Indian-built platform with a global mission:
              making electric vehicle charging simple, reliable and accessible
              for every driver — from Bangalore's tech corridors to highways
              anywhere on Earth. We combine India's deepest EV charging
              knowledge with world-class engineering.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-4 py-2 text-sm font-medium text-green-700 ring-1 ring-inset ring-green-100">
                <MapPin className="h-4 w-4" />
                Headquartered in India
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-gray-50 px-4 py-2 text-sm font-medium text-gray-700 ring-1 ring-inset ring-gray-200">
                <Globe2 className="h-4 w-4" />
                Serving drivers worldwide
              </span>
            </div>
          </div>
        </div>
        <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-white sm:h-32" />
      </div>

      {/* Impact metrics */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <dl className="grid grid-cols-1 gap-x-8 gap-y-16 text-center lg:grid-cols-4">
          {impactMetrics.map((metric) => (
            <div key={metric.id} className="mx-auto flex max-w-xs flex-col gap-y-4">
              <dt className="text-base leading-7 text-gray-600">{metric.label}</dt>
              <dd className="order-first text-3xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
                {metric.stat}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {/* Founder section */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-gray-900 via-gray-900 to-green-950">
          <div className="grid grid-cols-1 items-center gap-10 p-10 sm:p-16 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <p className="text-sm font-semibold uppercase tracking-widest text-green-400">
                Leadership
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                Rishit Agnihotri
              </h2>
              <p className="mt-1 text-lg font-medium text-green-400">Founder & Chief Executive Officer</p>
              <p className="mt-6 text-base leading-8 text-gray-300">
                Rishit founded Plug & Power with a conviction that India would
                not just adopt the electric future — it would build for it. He
                leads the company's product vision and global strategy,
                pairing Indian engineering rigour with a worldwide ambition:
                every EV driver, in every city, confident about their next
                charge.
              </p>
            </div>
            <div className="flex justify-center lg:justify-end">
              <div className="rounded-2xl bg-white/5 p-8 text-center ring-1 ring-white/10 backdrop-blur">
                <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-green-600 text-3xl font-bold text-white">
                  RA
                </div>
                <p className="mt-4 text-sm font-semibold text-white">Rishit Agnihotri</p>
                <p className="text-xs text-green-400">Founder & CEO</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Story */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8">
        <div className="mx-auto max-w-2xl lg:mx-0">
          <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">Our Story</h2>
          <p className="mt-6 text-lg leading-8 text-gray-600">
            From an Indian insight to a global platform.
          </p>
        </div>
        <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-3">
          {story.map((item) => (
            <div key={item.step} className="relative">
              <span className="text-5xl font-bold text-green-100">{item.step}</span>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">{item.title}</h3>
              <p className="mt-3 text-base leading-7 text-gray-600">{item.description}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Values */}
      <div className="bg-gray-50 py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
              What We Stand For
            </h2>
            <p className="mt-4 text-lg leading-8 text-gray-600">
              Four principles guide everything we ship.
            </p>
          </div>
          <div className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {values.map((value) => (
              <div key={value.title} className="rounded-2xl bg-white p-8 shadow-sm transition hover:shadow-md">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-50">
                  <value.icon className="h-5 w-5 text-green-600" />
                </div>
                <h3 className="mt-5 text-base font-semibold text-gray-900">{value.title}</h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">{value.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Sustainability */}
      <div className="relative isolate overflow-hidden bg-green-600 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:max-w-3xl">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Our Commitment to Sustainability
            </h2>
            <figure className="mt-10">
              <blockquote className="text-lg font-semibold leading-8 text-white">
                <p>
                  "India taught the world how to scale. Now we intend to show
                  how an electric future scales — clean, affordable and
                  accessible to every driver, everywhere. Plug & Power is
                  proudly built in India and proudly built for the world."
                </p>
              </blockquote>
              <figcaption className="mt-10 flex items-center gap-x-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-base font-semibold text-white ring-1 ring-white/20">
                  RA
                </div>
                <div className="text-base">
                  <div className="font-semibold text-white">Rishit Agnihotri</div>
                  <div className="mt-1 text-green-100">Founder & CEO</div>
                </div>
              </figcaption>
            </figure>
          </div>
        </div>
        <div className="absolute left-1/2 top-0 -z-10 -translate-x-1/2 blur-3xl xl:-top-6" aria-hidden="true">
          <div
            className="aspect-[1155/678] w-[72.1875rem] bg-gradient-to-tr from-[#50c878] to-[#9089fc] opacity-30"
            style={{
              clipPath:
                'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)',
            }}
          />
        </div>
      </div>

      {/* CTA */}
      <div className="mx-auto max-w-7xl px-6 py-20 text-center lg:px-8">
        <Users className="mx-auto h-10 w-10 text-green-600" />
        <h2 className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
          Join the electric revolution
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-lg text-gray-600">
          Create your free account, pick your vehicle, and make every charge count.
        </p>
        <a
          href="/login"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-green-500"
        >
          Get started free
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>
    </div>
  );
}
