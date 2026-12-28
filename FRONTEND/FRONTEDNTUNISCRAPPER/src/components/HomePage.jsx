import { Link } from "react-router-dom";
import {
  Globe,
  Zap,
  Shield,
  BarChart3,
  ArrowRight,
  Database,
  Bot,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";

const features = [
  {
    icon: Zap,
    title: "Extraction rapide",
    desc: "Récupérez des milliers de pages en quelques minutes grâce à notre moteur optimisé.",
  },
  {
    icon: Shield,
    title: "Fiabilité & sécurité",
    desc: "Vos comptes sont sécurisés, vos données sont protégées.",
  },
  {
    icon: BarChart3,
    title: "Analyse en temps réel",
    desc: "Visualisez et filtrez vos données extraites directement depuis la plateforme.",
  },
  {
    icon: Database,
    title: "Export flexible",
    desc: "Exporter les rapports et visualisations en PDF ou EXCEL.",
  },
  {
    icon: Bot,
    title: "Automatisation",
    desc: "Planifiez vos extractions et recevez des notifications automatiques.",
  },
  {
    icon: Globe,
    title: "Multi-sites",
    desc: "Extrayez depuis n'importe quel site web tunisien ou international.",
  },
];
const stats = [
  { value: "10K+", label: "Pages extraites" },
  { value: "99.2%", label: "Taux de réussite" },
  { value: "50+", label: "Sites supportés" },
  { value: "24/7", label: "Disponibilité" },
];
const HomePage = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Globe className="h-7 w-7 text-primary" />
            <span className="text-xl font-bold tracking-tight">
              TUNISCRAPPER
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login">
              <Button variant="ghost" size="sm">
                Connexion
              </Button>
            </Link>
            <Link to="/login">
              <Button size="sm" className="gap-1">
                Commencer <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/30" />
        <div className="relative max-w-6xl mx-auto px-6 py-24 md:py-32 text-center">
          <Badge text="Plateforme d'extraction web #1 en Tunisie" />
          <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight mt-6 leading-tight">
            Extrayez vos données web
            <br />
            <span className="text-primary">simplement et rapidement</span>
          </h1>
          <p className="text-muted-foreground text-lg md:text-xl max-w-2xl mx-auto mt-6">
            TUNISCRAPPER vous permet de collecter, analyser et exporter des
            données depuis n'importe quel site web en quelques clics.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
            <Link to="/dashboard">
              <Button size="lg" className="gap-2 text-base px-8">
                <Zap className="h-4 w-4" /> Lancer une extraction
              </Button>
            </Link>
            <Button
              variant="outline"
              size="lg"
              className="text-base px-8"
              onClick={() => window.open("https://www.tunipages.tn/", "_blank")}
            >
              En savoir plus
            </Button>
          </div>
        </div>
      </section>
      {/* Stats */}
      <section className="border-y border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-3xl md:text-4xl font-bold text-primary">
                {s.value}
              </p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>
      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold tracking-tight">
            Tout ce dont vous avez besoin
          </h2>
          <p className="text-muted-foreground mt-3 max-w-xl mx-auto">
            Une solution complète pour l'extraction et l'analyse de données web.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <Card
              key={f.title}
              className="group hover:shadow-md transition-shadow"
            >
              <CardContent className="py-6">
                <div className="rounded-lg bg-accent w-11 h-11 flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                  <f.icon className="h-5 w-5 text-primary" />
                </div>
                <h3 className="font-semibold mb-1">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
      {/* CTA */}
      <section className="bg-primary text-primary-foreground">
        <div className="max-w-6xl mx-auto px-6 py-16 text-center">
          <h2 className="text-3xl font-bold">Prêt à commencer ?</h2>
          <p className="mt-3 text-primary-foreground/80 max-w-lg mx-auto">
            Rejoignez TUNISCRAPPER et commencez à extraire vos données en
            quelques secondes.
          </p>
          <Link to="/dashboard">
            <Button
              size="lg"
              variant="secondary"
              className="mt-8 gap-2 text-base px-8"
            >
              Accéder au tableau de bord <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </section>
      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-primary" />
            <span className="font-semibold">TUNISCRAPPER</span>
          </div>
          <p className="text-sm text-muted-foreground">
            2026 TUNISCRAPPER. Tous droits réservés.
          </p>
        </div>
      </footer>
    </div>
  );
};
//eviter la répitition (principe DRY en programmation dont repeat yourself)
const Badge = ({ text }) => (
  <span className="inline-block rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-sm font-medium text-primary">
    {text}
  </span>
);
export default HomePage;
