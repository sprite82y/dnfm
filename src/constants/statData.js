// 面板物魔攻公式中的固定除数（DNF 手游面板换算常数）
// 站街物魔攻 = 站街力智 / STAT_PANEL_DIVISOR × 基础物魔攻 × (1 + 物魔攻百分比加成)
export const STAT_PANEL_DIVISOR = 250;

// 魔法封印可选词条：物魔攻 +9 / 力智 +23
export const MAGIC_SEAL_STATS = {
	atk: 9,
	int: 23,
};

// 龙鳞套装：每层 1% 技攻，每 1000 力智为每层额外 +0.07% 技攻
export const DRAGON_SCALE = {
	strengthStep: 1000,
	basePerLayer: 1,
	perThousand: 0.07,
	tiers: [
		{ grade: "史诗", layers: 70, buffCap: 9500 },
		{ grade: "传世", layers: 90, buffCap: 10500 },
		{ grade: "超凡", layers: 120, buffCap: 11500 },
	],
};

// 技能被动技攻的常用快速选择档位
export const PASSIVE_SKILL_ATTACK_PRESETS = [14, 27];

// 技能 buff 技攻的常用快速选择档位（站街不计算，进图主动释放后生效）
export const BUFF_SKILL_ATTACK_PRESETS = [12.5, 13];

// 贴膜技攻的三个快捷档位（可多选，按装备技攻乘算）
export const FILM_SKILL_ATTACK_PRESETS = [2.5, 2.5, 5];

// 百分比快速选择的游戏内数据。
// type：single=按钮单选；select=下拉单选；toggle=固定加成开关。
const SET_POTENTIAL_GRADES = ["稀有", "神器", "史诗", "传世"];
const SET_POTENTIAL_LEVELS = ["Ⅰ", "Ⅱ", "Ⅲ", "Ⅳ", "Ⅴ"];

// 大等级每级 +7%，小等级每级 +1%；超凡只有一个大等级，没有小等级
const createSetPotentialOptions = (startValue) => {
	const options = [];
	SET_POTENTIAL_GRADES.forEach((grade, gradeIndex) => {
		SET_POTENTIAL_LEVELS.forEach((level, levelIndex) => {
			options.push({
				key: `${grade}-${level}`,
				grade,
				level,
				label: `${grade}${level}`,
				value: startValue + gradeIndex * 7 + levelIndex,
			});
		});
	});
	options.push({
		key: "超凡",
		grade: "超凡",
		level: null,
		label: "超凡",
		value: startValue + 28,
	});
	return options;
};

const createSetPotentialGroup = (startValue) => ({
	key: "setPotential",
	label: "套装潜能",
	type: "setPotential",
	shared: true,
	grades: [...SET_POTENTIAL_GRADES, "超凡"],
	levels: SET_POTENTIAL_LEVELS,
	options: createSetPotentialOptions(startValue),
});

export const PERCENT_QUICK_GROUPS = {
	int: [
		{
			key: "top",
			label: "上衣",
			type: "single",
			options: [
				{ label: "稀有", value: 52 },
				{ label: "神器", value: 56 },
				{ label: "史诗", value: 60 },
				{ label: "传世", value: 64 },
			],
		},
		{
			key: "accessory",
			label: "辅助装备",
			type: "single",
			options: [
				{ label: "稀有", value: 20 },
				{ label: "神器", value: 30 },
				{ label: "史诗", value: 40 },
				{ label: "传世", value: 50 },
				{ label: "超凡", value: 60 },
			],
		},
		createSetPotentialGroup(60),
		{
			key: "fashionFace",
			label: "脸部",
			type: "toggle",
			value: 1,
			default: false,
			category: "fashion",
		},
		{
			key: "fashionChest",
			label: "胸部",
			type: "toggle",
			value: 1,
			default: false,
			category: "fashion",
		},
		{
			key: "fashionSet3",
			label: "3件套",
			type: "toggle",
			value: 5,
			default: false,
			category: "fashion",
		},
		{
			key: "fashionSet8",
			label: "8件套",
			type: "toggle",
			value: 5,
			default: false,
			category: "fashion",
		},
	],
	atk: [
		{
			key: "weapon",
			label: "武器",
			type: "single",
			default: 80,
			options: [
				{ label: "75级7星武器", value: 80 },
				{ label: "80级传世武器", value: 160 },
				{ label: "80级高级传世武器", value: 180 },
			],
		},
		{
			key: "weaponCostume",
			label: "武器装扮",
			type: "single",
			default: 10,
			category: "fashion",
			options: [
				{ label: "+10%", value: 10, labelIncludesValue: true },
				{ label: "+5%", value: 5, labelIncludesValue: true },
			],
		},
		{
			key: "pants",
			label: "下装",
			type: "single",
			options: [
				{ label: "稀有", value: 50 },
				{ label: "神器", value: 56 },
				{ label: "史诗", value: 62 },
				{ label: "传世", value: 68 },
			],
		},
		{
			key: "earring",
			label: "耳环",
			type: "single",
			options: [
				{ label: "稀有", value: 20 },
				{ label: "神器", value: 35 },
				{ label: "史诗", value: 50 },
				{ label: "传世", value: 65 },
				{ label: "超凡", value: 80 },
			],
		},
		createSetPotentialGroup(90),
		{
			key: "halo",
			label: "光环",
			type: "toggle",
			value: 3,
			default: true,
		},
		{
			key: "fashionWaist",
			label: "腰部",
			type: "toggle",
			value: 1,
			default: false,
			category: "fashion",
		},
		{
			key: "fashionShoes",
			label: "鞋部",
			type: "toggle",
			value: 1,
			default: false,
			category: "fashion",
		},
	],
};

// 装备毕业提升空间：按「部位单选」的当前档位与最高档位之差，统计还差的力智%/物魔攻%。
// 只统计已选择品级/武器档位的单选部位；未选择（null）的部位视为未配置、跳过。
// 不含套装潜能与开关类加成。
const GRADUATION_SLOT_KEYS = {
	int: ["top", "accessory"],
	atk: ["weapon", "pants", "earring"],
};

export const calculateGraduationGaps = (quickState) => {
	const result = { int: { rows: [], total: 0 }, atk: { rows: [], total: 0 } };
	if (!quickState || typeof quickState !== "object") return result;
	["int", "atk"].forEach((type) => {
		const state = quickState[type];
		const groups = PERCENT_QUICK_GROUPS[type] || [];
		GRADUATION_SLOT_KEYS[type].forEach((key) => {
			const group = groups.find((item) => item.key === key);
			if (!group || group.type !== "single" || !Array.isArray(group.options)) return;
			// 未选择该部位时不参与检测，避免把“未配置”误判为“离毕业还差满档”
			if (!Number.isFinite(state && state[key])) return;
			const current = state[key];
			const maxOption = group.options[group.options.length - 1];
			const gap = Math.max(0, maxOption.value - current);
			if (gap <= 0) return;
			const currentOption = group.options.find((option) => option.value === current) || null;
			result[type].rows.push({
				key,
				label: group.label,
				current,
				currentLabel: currentOption ? currentOption.label : "未选",
				maxValue: maxOption.value,
				maxLabel: maxOption.label,
				gap,
			});
			result[type].total += gap;
		});
	});
	return result;
};
