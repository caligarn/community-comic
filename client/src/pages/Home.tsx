import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { BookOpen, Loader2, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";

const PANELS_PER_PAGE = 6;

export default function Home() {
  const [currentPage, setCurrentPage] = useState(0);
  const [createPanelOpen, setCreatePanelOpen] = useState(false);
  const [contributorName, setContributorName] = useState("");
  const [textContent, setTextContent] = useState("");

  // For simplicity, we'll use the first story or create one
  const { data: stories, refetch: refetchStories } = trpc.stories.list.useQuery();
  const { data: panels, isLoading: panelsLoading, refetch: refetchPanels } = trpc.panels.listByStory.useQuery(
    { storyId: stories?.[0]?.id || 1 },
    { enabled: !!stories?.[0]?.id }
  );

  const createStoryMutation = trpc.stories.create.useMutation({
    onSuccess: () => {
      refetchStories();
    },
  });

  const createPanelMutation = trpc.panels.create.useMutation({
    onSuccess: () => {
      toast.success("Panel created successfully!");
      setCreatePanelOpen(false);
      setContributorName("");
      setTextContent("");
      refetchPanels();
    },
    onError: (error) => {
      toast.error(error.message || "Failed to create panel");
    },
  });

  // Create default story if none exists
  if (stories && stories.length === 0 && !createStoryMutation.isPending) {
    createStoryMutation.mutate({
      title: "Community Comic Story",
      description: "A collaborative comic created by the community",
    });
  }

  const handleCreatePanel = () => {
    if (!contributorName.trim()) {
      toast.error("Please enter your name");
      return;
    }
    if (!textContent.trim()) {
      toast.error("Please enter text content for the panel");
      return;
    }

    createPanelMutation.mutate({
      storyId: stories?.[0]?.id || 1,
      contributorName,
      textContent,
    });
  };

  const totalPages = panels ? Math.ceil(panels.length / PANELS_PER_PAGE) : 0;
  const currentPanels = panels?.slice(
    currentPage * PANELS_PER_PAGE,
    (currentPage + 1) * PANELS_PER_PAGE
  ) || [];

  const goToNextPage = () => {
    if (currentPage < totalPages - 1) {
      setCurrentPage(currentPage + 1);
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 0) {
      setCurrentPage(currentPage - 1);
    }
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
          <Button onClick={() => setCreatePanelOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Panel
          </Button>
        </div>
      </header>

      {/* Main Content - Comic Book Page */}
      <main className="container py-8 flex-1 flex flex-col">
        {panelsLoading ? (
          <div className="flex items-center justify-center flex-1">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : currentPanels.length > 0 ? (
          <div className="flex-1 flex flex-col">
            {/* Comic Page */}
            <Card className="flex-1 p-8 bg-card shadow-2xl">
              <div className="grid grid-cols-2 gap-6 h-full">
                {currentPanels.map((panel) => (
                  <div key={panel.id} className="flex flex-col border-2 border-border rounded-lg overflow-hidden bg-background">
                    {/* Panel Image */}
                    <div className="relative aspect-[4/3] bg-muted">
                      <img
                        src={panel.imageUrl}
                        alt={`Panel ${panel.panelNumber}`}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute top-2 left-2 bg-background/90 px-2 py-1 rounded text-xs font-bold">
                        #{panel.panelNumber}
                      </div>
                    </div>
                    {/* Panel Text */}
                    <div className="p-4 bg-background flex-1 flex flex-col">
                      <p className="text-sm text-foreground mb-2 flex-1">{panel.textContent}</p>
                      <p className="text-xs text-muted-foreground italic">
                        by {panel.contributorName || panel.userName || "Anonymous"}
                      </p>
                    </div>
                  </div>
                ))}
                {/* Empty slots if less than 6 panels */}
                {currentPanels.length < PANELS_PER_PAGE &&
                  Array.from({ length: PANELS_PER_PAGE - currentPanels.length }).map((_, i) => (
                    <div key={`empty-${i}`} className="border-2 border-dashed border-border rounded-lg flex items-center justify-center bg-muted/20">
                      <p className="text-muted-foreground text-sm">Empty slot</p>
                    </div>
                  ))}
              </div>
            </Card>

            {/* Page Navigation */}
            <div className="flex items-center justify-center gap-4 mt-6">
              <Button
                variant="outline"
                size="icon"
                onClick={goToPrevPage}
                disabled={currentPage === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage + 1} of {Math.max(1, totalPages)}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={goToNextPage}
                disabled={currentPage >= totalPages - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <BookOpen className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
              <h4 className="text-xl font-semibold mb-2 text-foreground">No panels yet</h4>
              <p className="text-muted-foreground mb-6">Be the first to add a panel to this comic!</p>
              <Button onClick={() => setCreatePanelOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add First Panel
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Create Panel Dialog */}
      <Dialog open={createPanelOpen} onOpenChange={setCreatePanelOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Panel to Comic</DialogTitle>
            <DialogDescription>
              Create a new panel with your name and text. An image will be automatically generated in comic book style based on your text and previous panels.
            </DialogDescription>
          </DialogHeader>

          {/* Show previous panels context */}
          {panels && panels.length > 0 && (
            <div className="bg-muted/50 rounded-lg p-3 mb-4">
              <p className="text-xs font-semibold text-muted-foreground mb-2">Previous panels for context:</p>
              <div className="space-y-1">
                {panels.slice(-3).map((panel) => (
                  <p key={panel.id} className="text-xs text-muted-foreground">
                    <span className="font-medium">Panel {panel.panelNumber}:</span> {panel.textContent.slice(0, 80)}{panel.textContent.length > 80 ? '...' : ''}
                  </p>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="contributorName">Your Name</Label>
              <Input
                id="contributorName"
                placeholder="Enter your name..."
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="textContent">Panel Text</Label>
              <Textarea
                id="textContent"
                placeholder="Enter dialogue, narration, or scene description for this panel..."
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                rows={5}
              />
              <p className="text-xs text-muted-foreground">
                AI will automatically generate comic book style artwork based on your text and previous panels
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreatePanelOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreatePanel}
              disabled={createPanelMutation.isPending}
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
