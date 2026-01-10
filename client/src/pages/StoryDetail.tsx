import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getLoginUrl } from "@/const";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Loader2, Plus, ImageIcon } from "lucide-react";
import { Link, useParams } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function StoryDetail() {
  const params = useParams<{ id: string }>();
  const storyId = parseInt(params.id || "0", 10);
  const { user, isAuthenticated } = useAuth();
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [textContent, setTextContent] = useState("");
  const [imagePrompt, setImagePrompt] = useState("");

  const { data: story, isLoading: storyLoading } = trpc.stories.getById.useQuery({ id: storyId });
  const { data: panels, isLoading: panelsLoading, refetch: refetchPanels } = trpc.panels.listByStory.useQuery({ storyId });
  const { data: rateLimit, refetch: refetchRateLimit } = trpc.panels.checkRateLimit.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const createPanelMutation = trpc.panels.create.useMutation({
    onSuccess: () => {
      toast.success("Panel created successfully!");
      setCreatePanelOpen(false);
      setTextContent("");
      setImagePrompt("");
      refetchPanels();
      refetchRateLimit();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create panel");
    },
  });

  const handleCreatePanel = () => {
    if (!textContent.trim()) {
      toast.error("Please enter text content for the panel");
      return;
    }
    if (!imagePrompt.trim()) {
      toast.error("Please enter an image prompt");
      return;
    }

    createPanelMutation.mutate({
      storyId,
      textContent,
      imagePrompt,
    });
  };

  if (storyLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!story) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background">
        <h2 className="text-2xl font-bold mb-4 text-foreground">Story not found</h2>
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Home
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container py-4">
          <div className="flex items-center gap-4 mb-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Link>
            </Button>
          </div>
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-3xl font-bold text-card-foreground">{story.title}</h1>
                <Badge variant={story.status === 'active' ? 'default' : 'secondary'}>
                  {story.status}
                </Badge>
              </div>
              {story.description && (
                <p className="text-muted-foreground">{story.description}</p>
              )}
              <p className="text-sm text-muted-foreground mt-2">
                Created by {story.creatorName || "Unknown"}
              </p>
            </div>
            {isAuthenticated ? (
              <div className="flex flex-col items-end gap-2">
                <Button onClick={() => setCreatePanelOpen(true)} disabled={!rateLimit?.canSubmit}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Panel
                </Button>
                {rateLimit && (
                  <span className="text-sm text-muted-foreground">
                    {rateLimit.remaining} panel{rateLimit.remaining !== 1 ? 's' : ''} remaining today
                  </span>
                )}
              </div>
            ) : (
              <Button asChild>
                <a href={getLoginUrl()}>Sign In to Contribute</a>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Panels */}
      <main className="container py-8">
        {panelsLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : panels && panels.length > 0 ? (
          <div className="space-y-8">
            {panels.map((panel) => (
              <Card key={panel.id} className="overflow-hidden">
                <CardHeader className="bg-muted/50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">Panel {panel.panelNumber}</Badge>
                      <span className="text-sm text-muted-foreground">
                        by {panel.userName || "Anonymous"}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {new Date(panel.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="grid md:grid-cols-2 gap-0">
                    {/* Image */}
                    <div className="relative aspect-square bg-muted">
                      <img
                        src={panel.imageUrl}
                        alt={`Panel ${panel.panelNumber}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    {/* Text Content */}
                    <div className="p-6 flex items-center">
                      <div className="prose prose-sm max-w-none">
                        <p className="text-foreground whitespace-pre-wrap">{panel.textContent}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <ImageIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-xl font-semibold mb-2 text-foreground">No panels yet</h4>
            <p className="text-muted-foreground mb-6">Be the first to add a panel to this story!</p>
            {isAuthenticated && (
              <Button onClick={() => setCreatePanelOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Panel
              </Button>
            )}
          </div>
        )}
      </main>

      {/* Create Panel Dialog */}
      <Dialog open={createPanelOpen} onOpenChange={setCreatePanelOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Panel to Story</DialogTitle>
            <DialogDescription>
              Create a new panel with text and AI-generated artwork. Your panel will be added to the end of the story.
            </DialogDescription>
          </DialogHeader>

          {rateLimit && !rateLimit.canSubmit && (
            <Alert variant="destructive">
              <AlertDescription>
                You've reached your daily limit of 10 panels. Try again tomorrow!
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="textContent">Panel Text</Label>
              <Textarea
                id="textContent"
                placeholder="Enter dialogue, narration, or captions for this panel..."
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                rows={4}
              />
              <p className="text-xs text-muted-foreground">
                This text will appear alongside your panel image
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="imagePrompt">Image Prompt</Label>
              <Textarea
                id="imagePrompt"
                placeholder="Describe the scene you want to generate (e.g., 'A superhero flying over a city at sunset')..."
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                rows={3}
              />
              <p className="text-xs text-muted-foreground">
                AI will generate artwork based on this description
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreatePanelOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreatePanel}
              disabled={createPanelMutation.isPending || !rateLimit?.canSubmit}
            >
              {createPanelMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              {createPanelMutation.isPending ? "Creating Panel..." : "Create Panel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
