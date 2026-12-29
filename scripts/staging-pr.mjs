// Run after fetching tags and pushing the feature branch.
import {execFileSync} from "node:child_process";
const git=(...args)=>execFileSync("git",args,{encoding:"utf8"}).trim();
const current=git("tag","--merged","origin/staging","--sort=-version:refname").split("\n").find(t=>/^v\d+\.\d+\.\d+$/.test(t));
if(!current)throw Error("Fetch staging and version tags first");
const next=current.replace(/\d+$/,n=>String(Number(n)+1));
const [summary,body]=process.argv.slice(2);
if(!summary||!body)throw Error("Provide a summary and PR body");
execFileSync("gh",["pr","create","--draft","--base","staging","--head",git("branch","--show-current"),"--title",next+" — "+summary,"--body",body],{stdio:"inherit"});
