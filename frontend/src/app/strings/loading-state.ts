export const LOADING_STATE_TEMPLATE = `
  @if (failed()) {
    <section role="alert">
      <p>{{ messages.ERROR }}</p>
      <button type="button" (click)="reload()">{{ messages.RELOAD }}</button>
    </section>
  } @else {
    <section role="status" aria-live="polite" aria-busy="true">
      <span class="visually-hidden">{{ label() ?? messages.LOADING }}</span>
      <div [class]="'loading-skeleton loading-skeleton--' + variant()"
           [attr.data-skeleton]="variant()" aria-hidden="true">
        @for (item of items(); track item) {
          <div class="skeleton-item">
            @if (variant() === 'rows') {
              <span class="skeleton skeleton-avatar"></span>
            }
            @if (variant() === 'table') {
              @for (column of columns; track column) {
                <span class="skeleton"></span>
              }
            } @else if (variant() === 'chart') {
              <span class="skeleton skeleton-heading"></span>
              <div class="skeleton-chart">
                @for (column of columns; track column) {
                  <span class="skeleton skeleton-bar"></span>
                }
              </div>
            } @else {
              <span class="skeleton skeleton-heading"></span>
              <span class="skeleton"></span>
              @if (variant() === 'cards') {
                <span class="skeleton short"></span>
                <span class="skeleton skeleton-action"></span>
              }
              @if (variant() === 'rows') {
                <span class="skeleton skeleton-row-meta"></span>
              }
            }
          </div>
        }
      </div>
    </section>
  }
`;

export const LOADING_STATE_STYLES = `
  :host { display: block; min-width: 0; }
  section { box-sizing: border-box; overflow-wrap: anywhere; }
  .visually-hidden {
    position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
    overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0;
  }
  .loading-skeleton { display: grid; gap: 1rem; }
  .loading-skeleton--cards {
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 24rem));
  }
  .skeleton-item { min-width: 0; box-sizing: border-box; }
  .loading-skeleton--cards .skeleton-item,
  .loading-skeleton--tree .skeleton-item {
    padding: 1rem; border: 1px solid #dbe5ef; border-radius: .6rem; background: #fff;
  }
  .loading-skeleton--cards .skeleton-item { min-height: 13rem; }
  .loading-skeleton--tree {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    min-height: min(68vh, 48rem); padding: 1rem;
    background: #f4f7fb; align-content: start; box-sizing: border-box;
  }
  .loading-skeleton--tree .skeleton-item { height: 86px; }
  .loading-skeleton--table .skeleton-item {
    display: grid; grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 1rem; padding: 1rem; border-bottom: 1px solid #dbe5ef;
  }
  .loading-skeleton--chart .skeleton-item { min-height: 280px; padding: 1rem; }
  .loading-skeleton--lines .skeleton-item { min-height: 3.5rem; }
  .loading-skeleton--rows .skeleton-item {
    display: grid; grid-template-columns: 2.75rem minmax(0, 1fr) 6rem;
    column-gap: 1rem; align-items: center; min-height: 6.5rem;
    padding: 1.5rem; border-bottom: 1px solid #dbe5ef;
  }
  .loading-skeleton--rows .skeleton { grid-column: 2; margin: .25rem 0; }
  .loading-skeleton--rows .skeleton-avatar {
    grid-column: 1; grid-row: 1 / 3; height: 2.75rem; border-radius: .625rem;
  }
  .loading-skeleton--rows .skeleton-row-meta { grid-column: 3; grid-row: 1 / 3; }
  .skeleton {
    display: block; height: .9rem; margin: .75rem 0; border-radius: .4rem;
    background: #e2e8f0; animation: pulse 1.5s ease-in-out infinite alternate;
  }
  .skeleton-heading { width: 70%; height: 1.2rem; }
  .short { width: 65%; }
  .skeleton-action { width: 40%; height: 2.5rem; margin-top: 1.5rem; }
  .skeleton-chart {
    display: flex; align-items: end; gap: 6%; height: 200px;
    border-bottom: 1px solid #cbd5e1;
  }
  .skeleton-bar { flex: 1; height: 55%; margin: 0; }
  .skeleton-bar:nth-child(even) { height: 80%; }
  button { font: inherit; padding: .6rem 1rem; cursor: pointer; }
  button:focus-visible { outline: 3px solid #064bad; outline-offset: 3px; }
  @keyframes pulse { to { opacity: .45; } }
  @media (max-width: 48rem) {
    .loading-skeleton--rows .skeleton-item {
      grid-template-columns: 2.25rem minmax(0, 1fr); gap: .5rem .75rem; padding: 1rem;
    }
    .loading-skeleton--rows .skeleton-avatar { height: 2.25rem; }
    .loading-skeleton--rows .skeleton-row-meta { grid-column: 2; grid-row: 3; width: 40%; }
    .loading-skeleton--tree { grid-template-columns: repeat(2, minmax(0, 1fr)); min-height: 16rem; }
    .loading-skeleton--table .skeleton-item { gap: .5rem; padding: .75rem .25rem; }
  }
  @media (prefers-reduced-motion: reduce) { .skeleton { animation: none; } }
`;
