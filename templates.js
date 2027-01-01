// 审核 GitHub 投稿后，将句式添加到这里；source 可记录原帖或投稿 Issue。
// history 填写语录来历；original 可指定档案中展示的原句，默认使用 pattern。
const builtins = [
  {
    name:"手填权重体",
    pattern:"我已经完全解决了{AI可解释性}，以后大家不需要再使用{反向传播算法优化}，{权重}可以直接{手填}。",
    english:"I have completely solved {AI interpretability}. Nobody needs {backpropagation} anymore. The {weights} can now be {filled in by hand}.",
    labels:["解决了什么","淘汰什么做法","操作对象","离谱的新做法"]
  },
  {
    name:"新时代开源宣言",
    original:"aygg and I have completely solved UESTC campus systems.\nA new era—the all-in-one era—is coming.\nWe will open-source it.",
    pattern:"{aygg}和我已经彻底搞定了{电子科技大学的校园系统}。\n一个新时代——{一体化}时代——即将到来。\n我们会把它开源。",
    english:"{aygg} and I have completely solved {UESTC campus systems}.\nA new era—the {all-in-one} era—is coming.\nWe will open-source it.",
    labels:["同行者","解决的难题","新时代的名字"]
  }
];
