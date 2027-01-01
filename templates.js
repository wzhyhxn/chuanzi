// 审核 GitHub 投稿后，将句式添加到这里；source 可记录原帖或投稿 Issue。
const builtins = [
  {name:"手填权重体", pattern:"我已经完全解决了{AI可解释性}，以后大家不需要再使用{反向传播算法优化}，{权重}可以直接{手填}。", labels:["解决了什么","淘汰什么做法","操作对象","离谱的新做法"]},
  {name:"新时代开源宣言", pattern:"{aygg} and I have completely solved {UESTC campus systems}.\nA new era—the {all-in-one} era—is coming.\nWe will open-source it.", labels:["同行者","解决的难题","新时代的名字"]}
];
