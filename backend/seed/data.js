import { DEMO_EMAIL } from "../src/config.js";

// Sample content for the seed script.
// hoursAgo: when it was posted. likes and comments use the usernames below.

// The password is public on purpose. It matches DEMO in frontend/src/config.js.
export const DEMO = { username: "demo_user", email: DEMO_EMAIL, password: "demo1234" };

export const SAMPLE_USERNAMES = ["maya_draws", "arjun_runs", "lena_bakes", "theo_reads"];

export const POSTS = [
  { author: "theo_reads", hoursAgo: 118, text: "Joined a library for the first time in ten years. Walked out with six books and a very heavy bag.",
    likes: ["maya_draws", "lena_bakes"], comments: [["lena_bakes", "Six is a strong start!"]] },
  { author: "arjun_runs", hoursAgo: 103, text: "First 5K without stopping today. Slow, but I'll take it.",
    likes: ["maya_draws", "lena_bakes", "theo_reads", "demo_user"], comments: [["maya_draws", "That's huge, well done!"], ["theo_reads", "Slow still counts. Congrats!"]] },
  { author: "lena_bakes", hoursAgo: 94, text: "Banana bread tip: roast the bananas in their skins for 15 minutes first. You're welcome.",
    likes: ["maya_draws", "theo_reads"], comments: [["arjun_runs", "Trying this on Sunday."]] },
  { author: "maya_draws", hoursAgo: 80, image: "plant", text: "Practised drawing leaves until this one finally looked alive.",
    likes: ["arjun_runs", "lena_bakes", "theo_reads"], comments: [["theo_reads", "Love the greens in this."], ["lena_bakes", "It looks healthier than my real plants."]] },
  { author: "theo_reads", hoursAgo: 71, text: "What's a book you finished in one sitting? Looking for something for a long train ride.",
    likes: ["demo_user"], comments: [["maya_draws", "And Then There Were None. I missed my stop because of it."], ["arjun_runs", "The Old Man and the Sea. Short and lovely."], ["lena_bakes", "Following this one for ideas."]] },
  { author: "arjun_runs", hoursAgo: 55, image: "sunrise", text: "Sketched this morning's view from the top of the hill. Worth the 5 am alarm.",
    likes: ["maya_draws", "lena_bakes", "theo_reads", "demo_user"], comments: [["maya_draws", "Those colours! You should draw more often."]] },
  { author: "lena_bakes", hoursAgo: 47, text: "My sourdough starter is alive again after two weeks in the fridge. Tougher than I am.",
    likes: ["arjun_runs"], comments: [["theo_reads", "Does it have a name yet?"], ["lena_bakes", "Clint Yeastwood."]] },
  { author: "maya_draws", hoursAgo: 30, text: "Small win: I cleaned my desk and found three pens I had already replaced.",
    likes: ["theo_reads", "lena_bakes"], comments: [] },
  { author: "theo_reads", hoursAgo: 22, image: "books", text: "This week's plan.",
    likes: ["maya_draws", "arjun_runs", "lena_bakes"], comments: [["maya_draws", "The candle is a nice touch."]] },
  { author: "arjun_runs", hoursAgo: 12, text: "Rest day. My legs are happy, and my head is already planning the next route.",
    likes: ["lena_bakes"], comments: [["lena_bakes", "Rest days deserve cake. I don't make the rules."]] },
  { author: "lena_bakes", hoursAgo: 5, image: "coffee", text: "Coffee first, everything else second.",
    likes: ["maya_draws", "arjun_runs", "theo_reads", "demo_user"], comments: [["theo_reads", "Agreed."], ["arjun_runs", "The only correct order."]] },
  { author: "demo_user", hoursAgo: 2, text: "Hello everyone! Just looking around. What should I post first?",
    likes: ["maya_draws", "theo_reads"], comments: [["maya_draws", "Welcome! A photo of your day is always a good start."]] },
];
