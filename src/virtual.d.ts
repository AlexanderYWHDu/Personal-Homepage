declare module 'virtual:content' {
  import type { Content } from './content/types.ts';
  const content: Content;
  export default content;
}
declare module 'virtual:site' {
  import type { Site } from './content/types.ts';
  const site: Site;
  export default site;
}
