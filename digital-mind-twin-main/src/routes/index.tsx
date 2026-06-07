import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Brain, MapPin, ListChecks, Sparkles, ImagePlus } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Mind — your AI memory assistant" },
      { name: "description", content: "Remember tasks, capture notes with photos, and pin where you left your things. An AI assistant for your everyday memory." },
      { property: "og:title", content: "Mind — your AI memory assistant" },
      { property: "og:description", content: "Tasks, notes, and location-pinned memories. Powered by AI recall." },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <main className="min-h-screen bg-warm-gradient">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-clay-gradient text-primary-foreground shadow-soft">
            <Brain className="h-5 w-5" />
          </div>
          <span className="font-display text-xl font-semibold">Mind</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link to="/auth" className="rounded-full px-4 py-2 text-sm font-medium text-foreground/80 hover:text-foreground">Sign in</Link>
          <Link to="/auth" className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground shadow-soft hover:opacity-90">Get started</Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-24 pt-12 md:pt-24">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className="max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Your second mind
          </span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
            Never forget <em className="text-primary not-italic">where</em>,
            <br /> <em className="text-primary not-italic">what</em>, or <em className="text-primary not-italic">when</em>.
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground md:text-xl">
            A warm, AI-powered memory companion. Capture tasks, jot notes with photos, and pin the exact spot where you left your keys, your car, anything.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/auth" className="rounded-full bg-primary px-7 py-3.5 text-base font-medium text-primary-foreground shadow-warm transition hover:scale-[1.02]">
              Start remembering
            </Link>
            <a href="#features" className="rounded-full border border-border bg-card px-7 py-3.5 text-base font-medium hover:bg-accent">
              See how
            </a>
          </div>
        </motion.div>

        <section id="features" className="mt-28 grid gap-6 md:grid-cols-3">
          {[
            { icon: ListChecks, title: "Tasks that stick", body: "Lightweight to-dos with due dates. Check them off, breathe easier." },
            { icon: ImagePlus, title: "Notes + photos", body: "Snap a picture of the wine you loved, the medicine you took, the page you read." },
            { icon: MapPin, title: "Pin a memory", body: "Tag your car in row 4B. Your keys on the kitchen shelf. Recall in one tap." },
          ].map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-3xl border border-border bg-card p-7 shadow-soft"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary text-primary">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold">{f.title}</h3>
              <p className="mt-2 text-muted-foreground">{f.body}</p>
            </motion.div>
          ))}
        </section>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mt-20 overflow-hidden rounded-3xl bg-clay-gradient p-10 shadow-warm md:p-14"
        >
          <div className="flex flex-col items-start gap-4 text-primary-foreground md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-display text-3xl font-semibold md:text-4xl">Just ask. Mind remembers.</h2>
              <p className="mt-2 max-w-xl opacity-90">"Where did I park?" "What did I write last Tuesday?" Conversational recall, built in.</p>
            </div>
            <Link to="/auth" className="rounded-full bg-background px-6 py-3 text-sm font-medium text-foreground hover:opacity-90">Create your mind →</Link>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        Made warmly. Your memories, kept yours.
      </footer>
    </main>
  );
}
