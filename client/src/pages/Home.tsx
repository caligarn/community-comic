import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { BookOpen, Plus, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newStoryTitle, setNewStoryTitle] = useState("");
  const [newStoryDescription, setNewStoryDescription] = useState("");

  const { data: stories, isLoading, refetch } = trpc.stories.list.useQuery();
  const createStoryMutation = trpc.stories.create.useMutation({
    onSuccess: () => {
      toast.success("Story created successfully!");
      setCreateDialogOpen(false);
      setNewStoryTitle("");
      setNewStoryDescription("");
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create story");
    },
  });

  const handleCreateStory = () => {
    if (!newStoryTitle.trim()) {
      toast.error("Please enter a story title");
      return;
    }
    createStoryMutation.mutate({
      title: newStoryTitle,
      description: newStoryDescription,
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            <h1 className="text-2xl font-bold text-card-foreground">Community Comic</h1>
          </div>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <span className="text-sm text-muted-foreground">Welcome, {user?.name || "User"}</span>
                {user?.role === 'admin' && (
                  <Button variant="outline" asChild>
                    <Link href="/admin">Admin Panel</Link>
                  </Button>
                )}
                <Button onClick={() => setCreateDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  New Story
                </Button>
              </>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>Sign In</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-gradient-to-b from-primary/10 to-background py-16">
        <div className="container text-center">
          <h2 className="text-4xl font-bold mb-4 text-foreground">Collaborative Comic Storytelling</h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
            Join a community of creators building evolving comic narratives together. Add panels with AI-generated artwork to ongoing stories.
          </p>
          {!isAuthenticated && (
            <Button size="lg" asChild>
              <a href={getLoginUrl()}>Get Started</a>
            </Button>
          )}
        </div>
      </section>

      {/* Stories Grid */}
      <main className="container py-12 flex-1">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-2xl font-semibold text-foreground">Ongoing Stories</h3>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : stories && stories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stories.map((story) => (
              <Link key={story.id} href={`/story/${story.id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg line-clamp-2">{story.title}</CardTitle>
                      <Badge variant={story.status === 'active' ? 'default' : 'secondary'}>
                        {story.status}
                      </Badge>
                    </div>
                    <CardDescription className="line-clamp-2">
                      {story.description || "No description provided"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-sm text-muted-foreground">
                      <p>Created by: {story.creatorName || "Unknown"}</p>
                      <p className="mt-1">{story.panelCount} panel{story.panelCount !== 1 ? 's' : ''}</p>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button variant="outline" className="w-full">
                      View Story
                    </Button>
                  </CardFooter>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-xl font-semibold mb-2 text-foreground">No stories yet</h4>
            <p className="text-muted-foreground mb-6">Be the first to create a collaborative comic story!</p>
            {isAuthenticated && (
              <Button onClick={() => setCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Story
              </Button>
            )}
          </div>
        )}
      </main>

      {/* Create Story Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Story</DialogTitle>
            <DialogDescription>
              Start a new collaborative comic story. Other users will be able to add panels to continue the narrative.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Story Title</Label>
              <Input
                id="title"
                placeholder="Enter a captivating title..."
                value={newStoryTitle}
                onChange={(e) => setNewStoryTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description (Optional)</Label>
              <Textarea
                id="description"
                placeholder="Describe the story premise or setting..."
                value={newStoryDescription}
                onChange={(e) => setNewStoryDescription(e.target.value)}
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateStory} disabled={createStoryMutation.isPending}>
              {createStoryMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Story
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
