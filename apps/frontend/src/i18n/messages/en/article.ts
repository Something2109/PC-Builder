/** Reading the articles. What only the editors see stays in English. */
export default {
  title: "Introductions & Guides",
  text: "PC build guides, hardware reviews and shared experience.",
  none: "No articles yet",
  noneText: "New articles will appear here when published.",

  // A topic, as in its address
  introduction: "introduction",
  guide: "guide",
  topicText: "Tutorials and articles about the {topic} topic.",
  noneInTopic: "There are no articles in this topic yet",
  comeBack: "Please come back later or contribute a new article.",
  productTopic: "{product} {topic}",
  productTopicText: "Articles on assembling, configuring and optimizing the {product}.",
  noneForProduct: "There isn't any article about {product} under {topic} yet.",
  failed: "Cannot find any part right now...",

  // An article
  cover: "Article cover",
  image: "Article image",
  empty: "This article has no content yet.",
  details: "Article Details",
  author: "Author",
  publishedOn: "Published",
  readTime: "Read Time",
  minutes: "~{minutes} min",
  views: "Views",
  status: "Status",
  published: "published",
  contents: "Table of Contents",
  related: "Related articles",
  articles: "articles",
  tags: "Tags",

  // Filters
  filterTopic: "Topic",
  filterTag: "Tag",
  filterTopicPlaceholder: "All topics",
  filterTagPlaceholder: "All tags",
  clearFilters: "Clear filters",
  removeFilter: "Remove {value}",
  loadingTags: "Loading tags...",
  tagsLoadError: "Could not load tags",
  noTags: "No tags yet",
  noMatch: "No articles match these filters",
  noMatchText: "Try removing a filter or view all articles.",
} as const;
