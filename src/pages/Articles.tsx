import { Calendar, Clock } from "lucide-react";
import Navigation from "@/components/Navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";

const Articles = () => {
  const articles = [
    {
      id: 1,
      slug: "howistartedbuildingwebsites",
      title: "How I Started Building Websites",
      description: "A few years ago, building a website felt almost impossible to me. But after connecting some dots and learning from different tools and technologies (especially git) everything slowly started to make sense",
      date: "2025-10-05",
      readTime: "5 min read",
      tags: ["React", "TypeScript", "Web Development"],
    },
    {
      id: 2,
      slug: "faro",
      title: "How did I start collecting relevant activity and frontend data from my website?",
      description: "Believe it or not, sometimes you learn about a need you didn’t even know you had - then you cannot live without it",
      date: "2025-10-09",
      readTime: "8 min read",
      tags: ["Node.js", "RUM", "Faro"],
    },
    {
      id: 3,
      slug: "realTimeReporting",
      title: "Real time reporting for your (almost) all-life-purposes",
      description: "One of my biggest deep pleasures dear readers is building things in general. I don’t know why but since I was young I tried to build and construct elements and tools for fun, I was a creative by then at an early stage.",
      date: "2025-10-22",
      readTime: "6 min read",
      tags: ["Grafana", "Google Spreadsheets", "Google Cloud"],
    },
    {
      id: 4,
      slug: "abuela",
      title: "A mi abuela",
      description: "",
      date: "2026-12-04",
      readTime: "3 min read",
      tags: ["Personal"],
    },
    {
      id: 5,
      slug: "cross variable datasources",
      title: "Building Reusable Grafana Dashboards for Multi-Tenant Environments",
      description: "How to decouple Grafana dashboards from hardcoded datasource UIDs using dashboard-level datasource variables so they scale across multi-tenant environments.",
      date: "2026-12-04",
      readTime: "5 min read",
      tags: ["Grafana", "Observability", "Multi-Tenant"],
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />

      <main className="container mx-auto px-6 pt-24 pb-12">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h1 className="text-4xl md:text-5xl font-bold mb-4 bg-gradient-to-r from-primary via-primary-glow to-accent bg-clip-text text-transparent">
              Articles
            </h1>
            <p className="text-xl text-muted-foreground">
              Thoughts, tutorials, and insights on software development
            </p>
          </div>

          <div className="space-y-6">
            {articles.map((article) => (
              <Link to={`/articles/${article.slug}`} key={article.id}>
                <Card
                  className="group hover:shadow-xl transition-all duration-300 cursor-pointer border-border hover:border-primary/50"
                >
                  <CardHeader>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mb-2">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        <span>{new Date(article.date).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{article.readTime}</span>
                      </div>
                    </div>
                    <CardTitle className="text-2xl group-hover:text-primary transition-colors">
                      {article.title}
                    </CardTitle>
                    <CardDescription className="text-base">
                      {article.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      {article.tags.map((tag) => (
                        <Badge key={tag} variant="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
};

export default Articles;
