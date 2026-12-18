import type { Illustration, Pose, PoseFrame } from './types.ts';

const front = {
  head: [[180, 49]],
  leftArm: [[160, 77], [152, 107], [154, 135]],
  rightArm: [[200, 77], [208, 107], [206, 135]],
  leftLeg: [[169, 135], [168, 181], [165, 224], [150, 228]],
  rightLeg: [[191, 135], [192, 181], [195, 224], [210, 228]],
};
const side = {
  head: [[170, 49]],
  leftArm: [[177, 77], [174, 107], [168, 135]],
  rightArm: [[185, 78], [186, 108], [180, 136]],
  leftLeg: [[180, 135], [176, 181], [174, 224], [160, 228]],
  rightLeg: [[188, 136], [192, 182], [193, 224], [179, 228]],
};
const wide = {
  ...front,
  leftLeg: [[165, 135], [144, 177], [128, 224], [112, 228]],
  rightLeg: [[195, 135], [216, 177], [232, 224], [248, 228]],
};
const supine = {
  head: [[77, 216]],
  leftArm: [[105, 209], [127, 220], [155, 223]],
  rightArm: [[110, 204], [131, 212], [156, 215]],
  leftLeg: [[165, 219], [208, 218], [250, 223], [256, 210]],
  rightLeg: [[161, 212], [203, 211], [245, 216], [251, 203]],
};
const sitting = {
  head: [[144, 140]],
  leftArm: [[149, 164], [132, 184], [151, 172]],
  rightArm: [[170, 159], [185, 179], [152, 172]],
  leftLeg: [[171, 218], [207, 192], [228, 224], [242, 228]],
  rightLeg: [[183, 214], [220, 188], [245, 220], [258, 225]],
};

const poses: Record<string, Illustration> = {};
function demo(id: string, view: string, period: number, ...frames: [string, Pose][]): void {
  poses[id] = { view, period, frames: frames.map(([caption, pose]) => ({ caption, pose })) };
}

function move(pose: Pose, dx: number, dy: number): Pose {
  return Object.fromEntries(Object.entries(pose).map(([part, points]) =>
    [part, points.map(([x, y]) => [x + dx, y + dy])],
  )) as Pose;
}

function mirror(pose: Pose): Pose {
  const flip = (points: number[][]): number[][] => points.map(([x, y]) => [360 - x, y]);
  return {
    head: flip(pose.head),
    leftArm: flip(pose.rightArm),
    rightArm: flip(pose.leftArm),
    leftLeg: flip(pose.rightLeg),
    rightLeg: flip(pose.leftLeg),
  };
}

{
  const dip = {
    ...move(front, 0, 9),
    leftLeg: [[169, 144], [164, 184], [165, 224], [150, 228]],
    rightLeg: [[191, 144], [196, 184], [195, 224], [210, 228]],
  };
  demo('hops', 'front', 1700,
    ['Stand with knees soft.', front],
    ['Bend your knees slightly.', dip],
    ['Make a small hop with both feet.', move(front, 0, -15)],
    ['Land quietly with bent knees.', dip]);
}

{
  const reach = {
    ...side,
    leftArm: [[177, 77], [169, 49], [172, 20]],
    rightArm: [[185, 78], [186, 50], [187, 22]],
  };
  const fold = {
    ...side,
    head: [[115, 123]],
    leftArm: [[132, 133], [119, 159], [111, 188]],
    rightArm: [[139, 126], [142, 155], [136, 183]],
    leftLeg: [[183, 145], [169, 184], [174, 224], [160, 228]],
    rightLeg: [[192, 140], [186, 181], [193, 224], [179, 228]],
  };
  demo('waves', 'left', 3900,
    ['Reach both hands overhead.', reach],
    ['Hinge at your hips and let both arms come down.', fold],
    ['Stand tall before reaching again.', side]);
}

{
  const ready = {
    ...front,
    leftArm: [[160, 77], [150, 103], [177, 102]],
    rightArm: [[200, 77], [210, 103], [183, 102]],
  };
  const turn = {
    ...ready,
    head: [[191, 49]],
    leftArm: [[176, 78], [174, 101], [202, 101]],
    rightArm: [[205, 75], [224, 97], [209, 101]],
    leftLeg: [[176, 135], [168, 181], [165, 224], [179, 227]],
  };
  demo('twists', 'front', 3300,
    ['Bring both hands to chest height.', ready],
    ['Turn your chest to one side. Let your feet pivot.', turn],
    ['Come back through center.', ready],
    ['Turn toward the other side.', mirror(turn)]);
}

{
  const raised = {
    ...front,
    leftArm: [[160, 77], [146, 50], [145, 21]],
    rightArm: [[200, 77], [216, 105], [222, 133]],
  };
  demo('arm_swings', 'front', 3100,
    ['Swing one arm up as the other lowers.', raised],
    ['Let both arms pass through the middle.', front],
    ['Swing the opposite arm up.', mirror(raised)],
    ['Lower both arms to switch again.', front]);
}

{
  const swing = {
    ...wide,
    head: [[188, 50]],
    leftArm: [[171, 76], [190, 96], [217, 111]],
    rightArm: [[205, 77], [219, 101], [196, 123]],
    leftLeg: [[169, 135], [147, 177], [128, 224], [142, 227]],
  };
  demo('dead_arms', 'front', 3400,
    ['Start with both arms loose.', wide],
    ['Turn your torso and let your arms follow.', swing],
    ['Pass through center with relaxed shoulders.', wide],
    ['Turn gently the other way.', mirror(swing)]);
}

{
  const low = {
    ...wide,
    leftArm: [[155, 80], [132, 104], [121, 129]],
    rightArm: [[194, 77], [166, 100], [130, 127]],
  };
  const high = {
    ...wide,
    head: [[191, 45]],
    leftArm: [[171, 76], [202, 65], [242, 40]],
    rightArm: [[208, 74], [231, 62], [249, 38]],
    leftLeg: [[171, 135], [152, 178], [131, 222], [128, 228]],
  };
  demo('golf_swings', 'front', 4000,
    ['Start with hands low on one side.', low],
    ['Sweep up across your body and pivot.', high],
    ['Reset with hands low on the other side.', mirror(low)],
    ['Sweep back across the other way.', mirror(high)]);
}

{
  const feetForward = {
    ...front,
    leftLeg: [[169, 135], [168, 181], [165, 224], [165, 231]],
    rightLeg: [[191, 135], [192, 181], [195, 224], [195, 231]],
  };
  const open = {
    ...feetForward,
    leftArm: [[160, 77], [128, 81], [96, 86]],
    rightArm: [[200, 77], [232, 81], [264, 86]],
  };
  const lift = {
    ...open,
    leftLeg: [[169, 135], [153, 150], [154, 191], [154, 198]],
  };
  demo('marches', 'front', 2900,
    ['Stand tall with both arms open.', open],
    ['Lift one knee to a comfortable height.', lift],
    ['Lower that foot back under you.', open],
    ['Lift the other knee.', mirror(lift)]);
}

{
  const up = {
    ...wide,
    leftArm: [[160, 77], [143, 45], [171, 24]],
    rightArm: [[200, 77], [217, 45], [189, 24]],
  };
  const down = {
    ...move(wide, 0, 24),
    leftArm: [[160, 101], [148, 130], [167, 151]],
    rightArm: [[200, 101], [212, 130], [193, 151]],
    leftLeg: [[165, 159], [133, 187], [128, 224], [112, 228]],
    rightLeg: [[195, 159], [227, 187], [232, 224], [248, 228]],
  };
  demo('ballet', 'front', 4100,
    ['Start wide with toes slightly turned out.', up],
    ['Bend your knees in the direction of your toes.', down],
    ['Press through both feet to rise.', up]);
}

{
  const hold = {
    head: [[220, 89]],
    leftArm: [[227, 117], [214, 144], [203, 167]],
    rightArm: [[235, 118], [224, 145], [213, 168]],
    leftLeg: [[230, 178], [169, 178], [169, 224], [155, 228]],
    rightLeg: [[238, 177], [179, 177], [179, 224], [165, 228]],
  };
  const forward = {
    ...hold,
    leftArm: [[227, 117], [194, 119], [165, 119]],
    rightArm: [[235, 118], [204, 121], [175, 121]],
  };
  const overhead = {
    ...hold,
    leftArm: [[227, 117], [220, 76], [207, 37]],
    rightArm: [[235, 118], [230, 77], [219, 36]],
  };
  demo('horse', 'wall-side', 3000,
    ['Keep your feet pointing forward and hold the wall sit with your knees at 90 degrees.', hold],
    ['Lift your hands forward.', forward],
    ['Raise both hands overhead without changing your leg position.', overhead],
    ['Lower your hands forward.', forward],
    ['Lower both hands to your sides and keep holding the wall sit.', hold]);
}

{
  const highLeft = {
    ...supine,
    leftLeg: [[165, 219], [198, 192], [234, 165], [249, 161]],
    rightLeg: [[161, 212], [205, 204], [247, 194], [259, 187]],
  };
  const highRight = {
    ...supine,
    leftLeg: [[165, 219], [207, 209], [249, 199], [262, 193]],
    rightLeg: [[161, 212], [196, 182], [228, 154], [242, 149]],
  };
  demo('flutter', 'mat', 1800,
    ['Keep your torso still and lift one leg slightly higher.', highLeft],
    ['Switch which foot is higher.', highRight]);
}

{
  const raised = {
    ...supine,
    leftLeg: [[165, 219], [177, 175], [184, 132], [198, 129]],
    rightLeg: [[161, 212], [167, 169], [174, 126], [185, 121]],
  };
  const lowLeft = [[165, 219], [203, 196], [239, 177], [254, 176]];
  const lowRight = [[161, 212], [198, 186], [234, 164], [246, 161]];
  demo('leg_drops', 'mat', 4300,
    ['Start with both legs raised.', raised],
    ['Lower one leg without letting your pelvis tip.', { ...raised, leftLeg: lowLeft }],
    ['Bring the leg back up.', raised],
    ['Lower the other leg.', { ...raised, rightLeg: lowRight }]);
}

{
  const long = {
    ...supine,
    leftLeg: [[165, 219], [205, 200], [244, 179], [259, 176]],
    rightLeg: [[161, 212], [201, 192], [239, 171], [254, 167]],
  };
  const tucked = {
    ...supine,
    leftLeg: [[165, 219], [154, 176], [195, 164], [209, 168]],
    rightLeg: [[161, 212], [148, 171], [189, 156], [202, 159]],
  };
  demo('hip_raises', 'mat', 3200,
    ['Reach both legs away from you.', long],
    ['Draw both knees in, keeping your hips on the mat.', tucked],
    ['Extend both legs together with control.', long]);
}

{
  const turnNear = {
    ...sitting,
    head: [[135, 139]],
    leftArm: [[143, 163], [121, 180], [123, 193]],
    rightArm: [[161, 162], [151, 181], [127, 192]],
  };
  const turnAway = {
    ...sitting,
    head: [[158, 135]],
    leftArm: [[163, 159], [185, 169], [204, 179]],
    rightArm: [[177, 155], [196, 157], [204, 176]],
  };
  demo('russian', 'seated', 4100,
    ['Sit with both feet supported and hands near your chest.', sitting],
    ['Turn your chest and hands to one side.', turnNear],
    ['Return through the middle.', sitting],
    ['Turn toward the other side.', turnAway]);
}

demo('tai_chi_base', 'front', 0,
  ['Keep your knees softly bent and your arms raised and rounded.', {
    head: [[180, 68]],
    leftArm: [[160, 96], [134, 120], [168, 111]],
    rightArm: [[200, 96], [226, 120], [192, 111]],
    leftLeg: [[167, 153], [140, 183], [146, 224], [130, 228]],
    rightLeg: [[193, 153], [220, 183], [214, 224], [230, 228]],
  }]);

{
  const setup = {
    head: [[60, 158]],
    leftArm: [[91, 175], [92, 226], [138, 226]],
    rightArm: [[98, 175], [101, 226], [147, 226]],
    leftLeg: [[168, 222], [229, 224], [284, 226], [287, 211]],
    rightLeg: [[175, 223], [236, 225], [291, 227], [294, 212]],
  };
  const braced = {
    ...setup,
    head: [[60, 131]],
    leftArm: [[96, 160], [96, 226], [142, 226]],
    rightArm: [[103, 160], [105, 226], [151, 226]],
    leftLeg: [[168, 192], [229, 207], [284, 226], [287, 211]],
    rightLeg: [[175, 193], [236, 208], [291, 227], [294, 212]],
  };
  const lifted = {
    ...braced,
    head: [[60, 131]],
    leftArm: [[96, 160], [96, 226], [142, 226]],
    rightArm: [[103, 160], [105, 226], [151, 226]],
    leftLeg: [[168, 185], [229, 205], [284, 226], [287, 211]],
    rightLeg: [[175, 186], [236, 206], [291, 227], [294, 212]],
  };
  demo('reverse_plank', 'mat', 0,
    ['Setup: brace on your forearms with elbows under your shoulders and heels planted.', braced],
    ['Hold your lifted hips by pressing through your forearms and heels.', lifted],
    ['Lower your hips to the mat with control.', setup]);
}

{
  const stance = {
    ...side,
    leftArm: [[177, 77], [185, 102], [160, 101]],
    rightArm: [[184, 78], [206, 102], [211, 129]],
    leftLeg: [[180, 135], [153, 176], [134, 224], [119, 228]],
    rightLeg: [[188, 136], [215, 172], [246, 216], [234, 228]],
  };
  const land = {
    ...move(stance, 0, 33),
    leftLeg: [[180, 168], [137, 187], [134, 224], [119, 228]],
    rightLeg: [[188, 169], [216, 213], [246, 216], [234, 228]],
  };
  const air = {
    ...move(stance, 0, -25),
    leftLeg: [[180, 110], [165, 151], [182, 190], [167, 193]],
    rightLeg: [[188, 111], [196, 151], [178, 190], [163, 193]],
  };
  const swap = (pose: Pose): Pose => ({
    ...pose, leftArm: pose.rightArm, rightArm: pose.leftArm,
    leftLeg: pose.rightLeg, rightLeg: pose.leftLeg,
  });
  demo('split', 'left', 3000,
    ['Start with one foot forward and the other back.', stance],
    ['Bend both knees before jumping.', land],
    ['Switch the lead leg in the air.', air],
    ['Land softly with the other leg forward.', swap(land)],
    ['Jump and switch back.', swap(air)]);
}

{
  const ready = {
    ...wide,
    leftArm: [[160, 77], [146, 105], [171, 113]],
    rightArm: [[200, 77], [214, 105], [189, 113]],
  };
  const land = {
    ...move(ready, -48, 20),
    leftLeg: [[110, 152], [87, 183], [91, 224], [75, 228]],
    rightLeg: [[147, 151], [134, 182], [87, 215], [72, 221]],
  };
  const air = move(ready, 0, -22);
  demo('lateral', 'front', 3600,
    ['Land on one leg and bring the other foot behind.', land],
    ['Push sideways toward the other foot.', air],
    ['Land on the other leg and lower into a shallow curtsy.', mirror(land)],
    ['Push back across to repeat.', air]);
}

{
  const hinge = {
    ...side,
    head: [[101, 114]],
    leftArm: [[126, 129], [120, 157], [110, 184]],
    rightArm: [[134, 122], [139, 148], [126, 175]],
    leftLeg: [[182, 139], [176, 180], [174, 224], [160, 228]],
    rightLeg: [[189, 134], [232, 119], [275, 108], [277, 122]],
  };
  demo('reach', 'left', 3600,
    ['Stand tall with your weight on one leg.', side],
    ['Hinge at the hip as the free leg reaches behind.', hinge],
    ['Return to standing. Switch legs on the next rep.', side]);
}

const wallFront: Pose = {
  head: [[180, 236]],
  leftArm: [[159, 207], [140, 217], [124, 224]],
  rightArm: [[201, 207], [220, 217], [236, 224]],
  leftLeg: [[168, 170], [166, 112], [165, 55], [156, 47]],
  rightLeg: [[192, 170], [194, 112], [195, 55], [204, 47]],
};
const wallOpen: Pose = {
  ...wallFront,
  leftLeg: [[168, 170], [122, 137], [165, 99], [155, 91]],
};

demo('wall_butterfly', 'wall-front', 6000,
  ['Start with both heels high. Slide one heel down.', wallFront],
  ['With one knee open, slide that heel back up.', wallOpen],
  ['Both legs are straight. Lower the other heel.', wallFront],
  ['Bring the open knee in as you slide the heel up.', mirror(wallOpen)]);

const atWall = move(supine, 112, 0);
demo('legs_wall', 'wall', 0,
  ['Lie back with both heels resting against the wall.', {
    ...atWall,
    leftLeg: [[277, 219], [295, 173], [299, 126], [285, 121]],
    rightLeg: [[273, 212], [290, 166], [296, 119], [283, 114]],
  }]);

demo('butterfly_stretch', 'seated', 0,
  ['Bring your soles together, let your knees open out, and sit tall.', {
    head: [[180, 126]],
    leftArm: [[158, 154], [146, 182], [164, 218]],
    rightArm: [[202, 154], [214, 182], [196, 218]],
    leftLeg: [[165, 212], [119, 204], [163, 226], [179, 227]],
    rightLeg: [[195, 212], [241, 204], [197, 226], [181, 227]],
  }]);

export { poses };
