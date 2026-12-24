// Dynamic imports cannot resolve relative to the single-file game's blob URL.
// Only the offline build needs the party module in the entry bundle.
export default {
  build:{rollupOptions:{output:{inlineDynamicImports:true}}}
}
