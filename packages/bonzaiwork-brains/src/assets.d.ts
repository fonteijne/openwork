// Template files are imported as text (`with { type: "text" }`; bun bundles them).
declare module "*.md" {
  const content: string;
  export default content;
}
declare module "*.txt" {
  const content: string;
  export default content;
}
declare module "*/LICENSE" {
  const content: string;
  export default content;
}
// The project brain starter (templates/project-brain/) also brings its validator, CI and ignore files.
declare module "*.py" {
  const content: string;
  export default content;
}
declare module "*.yml" {
  const content: string;
  export default content;
}
declare module "*/.gitignore" {
  const content: string;
  export default content;
}
declare module "*/.gitkeep" {
  const content: string;
  export default content;
}
