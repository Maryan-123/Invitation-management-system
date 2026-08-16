import React from 'react';

const Contact = () => {
  const contactInfo = [
    {
      label: 'Support Email',
      value: 'Digitalinvitationsystemteam@gmail.com',
      accent: 'primary',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.5}
            d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      ),
    },
    {
      label: 'Support Phone',
      value: '+252 61 393 658 88',
      accent: 'secondary',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2.5}
            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
          />
        </svg>
      ),
    },
  ];

  return (
    <section id="contact" className="relative overflow-hidden bg-primary px-8 py-24 md:px-12 md:py-32">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute -right-20 top-0 h-80 w-80 rounded-full bg-secondary/15 blur-3xl" />
        <div className="absolute -left-20 bottom-0 h-64 w-64 rounded-full bg-white/5 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <div className="space-y-8">
            <div className="inline-flex items-center rounded-full border border-secondary/30 bg-secondary/10 px-4 py-2">
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-secondary">Support</span>
            </div>
            <h2 className="text-4xl font-black uppercase leading-[0.95] tracking-tight text-white md:text-6xl">
              Need
              <br />
              <span className="text-secondary">Help?</span>
            </h2>
            <p className="max-w-lg text-lg font-medium leading-relaxed text-white/75">
              Have questions about setup or daily use? Our support team is ready to help your ceremony run smoothly.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {contactInfo.map((info) => {
              const isGreen = info.accent === 'secondary';
              return (
                <div
                  key={info.label}
                  className="group flex items-center gap-6 overflow-hidden rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-sm transition-all hover:border-white/20 hover:bg-white/10"
                >
                  <div
                    className={`flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-xl ${
                      isGreen ? 'bg-secondary text-white' : 'bg-white text-primary'
                    }`}
                  >
                    {info.icon}
                  </div>
                  <div>
                    <h3 className="mb-2 text-[10px] font-black uppercase tracking-[0.35em] text-white/50">
                      {info.label}
                    </h3>
                    <p className="break-all text-lg font-black tracking-tight text-white md:text-xl">{info.value}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-transparent via-secondary to-transparent" />
    </section>
  );
};

export default Contact;
