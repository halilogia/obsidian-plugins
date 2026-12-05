import { ItemView, type WorkspaceLeaf } from 'obsidian';
import { createRoot, type Root } from 'react-dom/client';
import type { RepoClient } from './app/lib/ports';
import { App } from './app/App';
import { t } from './i18n';
import type GravityHubPlugin from './main';
import { createMemoryRouter } from './memory-router';
import { createRepoClient } from './node-client';
import { applyTheme, readTheme } from './app/lib/theme';

export const VIEW_TYPE = 'gravityhub-view';

export class GravityHubView extends ItemView {
  private reactRoot: Root | null = null;
  private readonly router = createMemoryRouter();
  private readonly plugin: GravityHubPlugin;

  constructor(leaf: WorkspaceLeaf, plugin: GravityHubPlugin) {
    super(leaf);
    this.plugin = plugin;
  }

  getViewType(): string {
    return VIEW_TYPE;
  }

  getDisplayText(): string {
    return t('plugin.title');
  }

  getIcon(): string {
    return 'git-branch';
  }

  async onOpen(): Promise<void> {
    const container = this.contentEl;
    container.addClass('gravityhub-root-host');
    container.empty();

    this.adoptObsidianTheme();
    // Set the theme attribute before the first render so the view never flashes light.
    applyTheme(readTheme());
    container.addEventListener('click', this.handleAnchorClick, true);

    const client: RepoClient = createRepoClient(this.plugin.settings.rootPath, {
      includeUnversioned: this.plugin.settings.includeUnversioned,
      archiveFolders: this.plugin.settings.archiveFolders,
    });
    client.openMessages = async (repoName: string) => {
      const plugins = (this.app as unknown as { plugins?: { getPlugin?: (id: string) => unknown } }).plugins;
      const cockpit = plugins?.getPlugin?.('ai-cockpit') as
        | { openProjectMessages?: (projectName: string) => Promise<void> }
        | undefined;
      if (cockpit?.openProjectMessages) {
        await cockpit.openProjectMessages(repoName);
        return;
      }
      window.open(`obsidian://ai-cockpit-project?project=${encodeURIComponent(repoName)}`);
    };

    this.reactRoot = createRoot(container);
    this.reactRoot.render(<App client={client} router={this.router} />);
  }

  async onClose(): Promise<void> {
    this.contentEl.removeEventListener('click', this.handleAnchorClick, true);
    this.reactRoot?.unmount();
    this.reactRoot = null;
  }

  /** First open follows Obsidian's own theme; later opens keep the user's toggle. */
  private adoptObsidianTheme(): void {
    if (localStorage.getItem('gravityhub.theme')) return;
    const isDark = document.body.classList.contains('theme-dark');
    localStorage.setItem('gravityhub.theme', isDark ? 'dark' : 'light');
  }

  /** Hash links are a browser fallback; inside Obsidian they must stay in-memory. */
  private readonly handleAnchorClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement | null;
    const anchor = target?.closest?.('a[href^="#/"]') as HTMLAnchorElement | null;
    if (!anchor) return;
    event.preventDefault();
    this.router.navigate(anchor.getAttribute('href') ?? '/');
  };
}
