import { CircuitTemplate } from '../types/circuit';

export const CIRCUIT_TEMPLATES: CircuitTemplate[] = [
  {
    id: 'dol_motor',
    titleAr: 'تشغيل وإيقاف محرك ثلاثي الطور (DOL)',
    subtitleAr: 'دائرة قدرة + دائرة تحكم مع تعويض ذاتي وحماية أوفرلود',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'الدائرة الصناعية الأساسية لتشغيل محرك ثلاثي الطور عبر كنتاكتور KM1 وزر تشغيل/إيقاف وحماية حرارية FR1 ولمبة بيان للعطل.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 220, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع قدرة', x: 180, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'أقطاب رئيسية', x: 180, y: 320, rotation: 0, props: {} },
      { id: 'fr1_p', type: 'overload_power', tag: 'FR1', label: 'أوفرلود', x: 180, y: 440, rotation: 0, props: { tripCurrent: 12 } },
      { id: 'm1', type: 'motor_3ph', tag: 'M1', label: 'المحرك الرئيسي', x: 180, y: 560, rotation: 0, props: { ratedPowerKw: 4, loadFactor: 1 } },

      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع تحكم', x: 480, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'fr1_nc', type: 'overload_nc', tag: 'FR1', label: 'حماية', x: 480, y: 280, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف', x: 480, y: 380, rotation: 0, props: {} },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل', x: 480, y: 480, rotation: 0, props: {} },
      { id: 'km1_aux', type: 'aux_no', tag: 'KM1', label: 'تثبيت', x: 600, y: 480, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف KM1', x: 480, y: 580, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'hl1', type: 'pilot_lamp', tag: 'HL1', label: 'لمبة تشغيل', x: 600, y: 580, rotation: 0, props: { lampColor: 'green' } },

      { id: 'fr1_no', type: 'overload_no', tag: 'FR1', label: 'إنذار عطل', x: 720, y: 280, rotation: 0, props: {} },
      { id: 'hl2', type: 'pilot_lamp', tag: 'HL2', label: 'لمبة عطل', x: 720, y: 580, rotation: 0, props: { lampColor: 'red' } },
    ],
    wires: [
      // Power rails
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w10', fromComponentId: 'fr1_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w11', fromComponentId: 'fr1_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w12', fromComponentId: 'fr1_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'W1', wireType: 'L3' },

      // Control circuit
      { id: 'w13', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 140, y: 120 }, { x: 480, y: 120 }, { x: 480, y: 140 }] },
      { id: 'w14', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'fr1_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'w15', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control' },
      { id: 'w16', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control' },
      { id: 'w17', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_aux', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 480, y: 420 }, { x: 600, y: 420 }, { x: 600, y: 440 }] },
      { id: 'w18', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w19', fromComponentId: 'km1_aux', fromTerminalId: '14', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 600, y: 520 }, { x: 480, y: 520 }, { x: 480, y: 540 }] },
      { id: 'w20', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'hl1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 480, y: 540 }, { x: 600, y: 540 }] },

      // Fault branch
      { id: 'w21', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'fr1_no', toTerminalId: '97', wireType: 'control', waypoints: [{ x: 480, y: 220 }, { x: 720, y: 220 }, { x: 720, y: 240 }] },
      { id: 'w22', fromComponentId: 'fr1_no', fromTerminalId: '98', toComponentId: 'hl2', toTerminalId: 'X1', wireType: 'control' },

      // Neutral return
      { id: 'w23', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 260, y: 120 }, { x: 260, y: 640 }, { x: 480, y: 640 }, { x: 480, y: 620 }] },
      { id: 'w24', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'hl1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 480, y: 640 }, { x: 600, y: 640 }, { x: 600, y: 620 }] },
      { id: 'w25', fromComponentId: 'hl1', fromTerminalId: 'X2', toComponentId: 'hl2', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 600, y: 640 }, { x: 720, y: 640 }, { x: 720, y: 620 }] },
    ],
  },

  {
    id: 'forward_reverse',
    titleAr: 'عكس حركة محرك ثلاثي الطور (يمين / يسار)',
    subtitleAr: 'دائرة عكس دوران بكنتاكتورين KM1 و KM2 وإنترلوك كهربائي',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'يعمل المحرك بالاتجاه الأمامي عند الضغط على SB2 وبالاتجاه العكسي عبر SB3 مع قلب طورين وحماية إنترلوك تمنع تلامس الكنتاكتورين معاً.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 240, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي', x: 200, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'يمين', x: 140, y: 340, rotation: 0, props: {} },
      { id: 'km2_p', type: 'contactor_poles', tag: 'KM2', label: 'يسار', x: 300, y: 340, rotation: 0, props: {} },
      { id: 'fr1_p', type: 'overload_power', tag: 'FR1', label: 'أوفرلود', x: 200, y: 460, rotation: 0, props: { tripCurrent: 12 } },
      { id: 'm1', type: 'motor_3ph', tag: 'M1', label: 'محرك الحركة', x: 200, y: 580, rotation: 0, props: { ratedPowerKw: 4 } },

      // Control
      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع تحكم', x: 520, y: 160, rotation: 0, props: { initialOn: true } },
      { id: 'fr_nc', type: 'overload_nc', tag: 'FR1', label: 'أوفرلود', x: 520, y: 240, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف عام', x: 520, y: 320, rotation: 0, props: {} },

      // Forward branch
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل يمين', x: 520, y: 420, rotation: 0, props: {} },
      { id: 'km1_no', type: 'aux_no', tag: 'KM1', label: 'تثبيت يمين', x: 620, y: 420, rotation: 0, props: {} },
      { id: 'km2_nc', type: 'aux_nc', tag: 'KM2', label: 'إنترلوك', x: 520, y: 520, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف يمين', x: 520, y: 620, rotation: 0, props: {} },

      // Reverse branch
      { id: 'sb3', type: 'pushbutton_no', tag: 'SB3', label: 'تشغيل يسار', x: 740, y: 420, rotation: 0, props: {} },
      { id: 'km2_no', type: 'aux_no', tag: 'KM2', label: 'تثبيت يسار', x: 840, y: 420, rotation: 0, props: {} },
      { id: 'km1_nc', type: 'aux_nc', tag: 'KM1', label: 'إنترلوك', x: 740, y: 520, rotation: 0, props: {} },
      { id: 'km2_c', type: 'contactor_coil', tag: 'KM2', label: 'ملف يسار', x: 740, y: 620, rotation: 0, props: {} },
    ],
    wires: [
      // Supply to Q1
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },

      // Q1 to KM1_P
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 160, y: 240 }, { x: 160, y: 260 }, { x: 100, y: 260 }, { x: 100, y: 300 }] },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 200, y: 240 }, { x: 200, y: 270 }, { x: 140, y: 270 }, { x: 140, y: 300 }] },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 240, y: 240 }, { x: 240, y: 280 }, { x: 180, y: 280 }, { x: 180, y: 300 }] },

      // Q1 to KM2_P (L1 and L3 swapped on output or input -> swap at output!)
      { id: 'w7', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km2_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 160, y: 260 }, { x: 260, y: 260 }, { x: 260, y: 300 }] },
      { id: 'w8', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km2_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 200, y: 270 }, { x: 300, y: 270 }, { x: 300, y: 300 }] },
      { id: 'w9', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km2_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 240, y: 280 }, { x: 340, y: 280 }, { x: 340, y: 300 }] },

      // KM1_P to FR1_P
      { id: 'w10', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 100, y: 380 }, { x: 100, y: 400 }, { x: 160, y: 400 }, { x: 160, y: 420 }] },
      { id: 'w11', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 140, y: 380 }, { x: 140, y: 410 }, { x: 200, y: 410 }, { x: 200, y: 420 }] },
      { id: 'w12', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 180, y: 380 }, { x: 180, y: 415 }, { x: 240, y: 415 }, { x: 240, y: 420 }] },

      // KM2_P to FR1_P (L1 <-> L3 swapped!)
      { id: 'w13', fromComponentId: 'km2_p', fromTerminalId: '2', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L1', waypoints: [{ x: 260, y: 380 }, { x: 260, y: 415 }, { x: 240, y: 415 }, { x: 240, y: 420 }] },
      { id: 'w14', fromComponentId: 'km2_p', fromTerminalId: '4', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 300, y: 380 }, { x: 300, y: 410 }, { x: 200, y: 410 }, { x: 200, y: 420 }] },
      { id: 'w15', fromComponentId: 'km2_p', fromTerminalId: '6', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L3', waypoints: [{ x: 340, y: 380 }, { x: 340, y: 400 }, { x: 160, y: 400 }, { x: 160, y: 420 }] },

      // FR1_P to Motor
      { id: 'w16', fromComponentId: 'fr1_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w17', fromComponentId: 'fr1_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w18', fromComponentId: 'fr1_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'W1', wireType: 'L3' },

      // Control Common
      { id: 'w19', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 160, y: 120 }, { x: 520, y: 120 }] },
      { id: 'w20', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'fr_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'w21', fromComponentId: 'fr_nc', fromTerminalId: '96', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control' },

      // Forward Control
      { id: 'w22', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control' },
      { id: 'w23', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 520, y: 360 }, { x: 620, y: 360 }, { x: 620, y: 380 }] },
      { id: 'w24', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'km2_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w25', fromComponentId: 'km1_no', fromTerminalId: '14', toComponentId: 'km2_nc', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 620, y: 460 }, { x: 520, y: 460 }, { x: 520, y: 480 }] },
      { id: 'w26', fromComponentId: 'km2_nc', fromTerminalId: '22', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },

      // Reverse Control
      { id: 'w27', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb3', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 520, y: 360 }, { x: 740, y: 360 }, { x: 740, y: 380 }] },
      { id: 'w28', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km2_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 740, y: 360 }, { x: 840, y: 360 }, { x: 840, y: 380 }] },
      { id: 'w29', fromComponentId: 'sb3', fromTerminalId: '4', toComponentId: 'km1_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w30', fromComponentId: 'km2_no', fromTerminalId: '14', toComponentId: 'km1_nc', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 840, y: 460 }, { x: 740, y: 460 }, { x: 740, y: 480 }] },
      { id: 'w31', fromComponentId: 'km1_nc', fromTerminalId: '22', toComponentId: 'km2_c', toTerminalId: 'A1', wireType: 'control' },

      // Neutral
      { id: 'w32', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 280, y: 120 }, { x: 280, y: 680 }, { x: 520, y: 680 }, { x: 520, y: 660 }] },
      { id: 'w33', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'km2_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 520, y: 680 }, { x: 740, y: 680 }, { x: 740, y: 660 }] },
    ],
  },

  {
    id: 'star_delta',
    titleAr: 'إقلاع محرك نجمة - مثلث أوتوماتيكي (Y / Δ)',
    subtitleAr: 'ثلاثة كنتاكتورات (KM1 رئيسي، KM2 نجمة، KM3 مثلث) + تايمر KT1',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'يبدأ المحرك بتوصيلة نجمة (Y) لتخفيض تيار البدء، وبعد انتهاء زمن التايمر KT1 (4 ثوانٍ) ينتقل أوتوماتيكياً إلى توصيلة مثلث (Δ).',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 200, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي', x: 160, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 40 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'رئيسي', x: 160, y: 320, rotation: 0, props: {} },
      { id: 'm1', type: 'motor_3ph_sd', tag: 'M1', label: 'محرك 6 أطراف', x: 160, y: 460, rotation: 0, props: { ratedPowerKw: 11 } },
      { id: 'km3_p', type: 'contactor_poles', tag: 'KM3', label: 'مثلث Δ', x: 160, y: 600, rotation: 0, props: {} },
      { id: 'km2_p', type: 'contactor_poles', tag: 'KM2', label: 'نجمة Y', x: 320, y: 600, rotation: 0, props: {} },

      // Control
      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع تحكم', x: 520, y: 160, rotation: 0, props: { initialOn: true } },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف', x: 520, y: 260, rotation: 0, props: {} },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل', x: 520, y: 360, rotation: 0, props: {} },
      { id: 'km1_no', type: 'aux_no', tag: 'KM1', label: 'تثبيت', x: 620, y: 360, rotation: 0, props: {} },

      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'رئيسي', x: 520, y: 600, rotation: 0, props: {} },
      { id: 'kt1', type: 'timer_on', tag: 'KT1', label: 'تايمر 4ث', x: 620, y: 600, rotation: 0, props: { delaySeconds: 4 } },

      // Star branch
      { id: 'kt1_nc', type: 'timer_nc', tag: 'KT1', label: 'نهاية نجمة', x: 740, y: 440, rotation: 0, props: {} },
      { id: 'km3_nc', type: 'aux_nc', tag: 'KM3', label: 'إنترلوك', x: 740, y: 520, rotation: 0, props: {} },
      { id: 'km2_c', type: 'contactor_coil', tag: 'KM2', label: 'ملف نجمة', x: 740, y: 600, rotation: 0, props: {} },

      // Delta branch
      { id: 'kt1_no', type: 'timer_no', tag: 'KT1', label: 'بدء مثلث', x: 860, y: 440, rotation: 0, props: {} },
      { id: 'km2_nc', type: 'aux_nc', tag: 'KM2', label: 'إنترلوك', x: 860, y: 520, rotation: 0, props: {} },
      { id: 'km3_c', type: 'contactor_coil', tag: 'KM3', label: 'ملف مثلث', x: 860, y: 600, rotation: 0, props: {} },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'W1', wireType: 'L3' },

      // Bottom windings to KM3 (Delta) and KM2 (Star)
      { id: 'w10', fromComponentId: 'm1', fromTerminalId: 'W2', toComponentId: 'km3_p', toTerminalId: '1', wireType: 'L3' },
      { id: 'w11', fromComponentId: 'm1', fromTerminalId: 'U2', toComponentId: 'km3_p', toTerminalId: '3', wireType: 'L1' },
      { id: 'w12', fromComponentId: 'm1', fromTerminalId: 'V2', toComponentId: 'km3_p', toTerminalId: '5', wireType: 'L2' },

      // KM3 bottom to L1, L2, L3 (so U1-W2 gets L1-L3? Wait: U1=L1, U2=L2, V1=L2, V2=L3, W1=L3, W2=L1)
      { id: 'w13', fromComponentId: 'km3_p', fromTerminalId: '2', toComponentId: 'q1', toTerminalId: '2', wireType: 'L1', waypoints: [{ x: 120, y: 640 }, { x: 120, y: 680 }, { x: 80, y: 680 }, { x: 80, y: 240 }, { x: 120, y: 240 }] },
      { id: 'w14', fromComponentId: 'km3_p', fromTerminalId: '4', toComponentId: 'q1', toTerminalId: '4', wireType: 'L2', waypoints: [{ x: 160, y: 640 }, { x: 160, y: 690 }, { x: 70, y: 690 }, { x: 70, y: 250 }, { x: 160, y: 250 }] },
      { id: 'w15', fromComponentId: 'km3_p', fromTerminalId: '6', toComponentId: 'q1', toTerminalId: '6', wireType: 'L3', waypoints: [{ x: 200, y: 640 }, { x: 200, y: 700 }, { x: 60, y: 700 }, { x: 60, y: 260 }, { x: 200, y: 260 }] },

      // Star Contactor KM2 top bridged to W2, U2, V2, and bottom shorted together!
      { id: 'w16', fromComponentId: 'm1', fromTerminalId: 'W2', toComponentId: 'km2_p', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 500 }, { x: 120, y: 530 }, { x: 280, y: 530 }, { x: 280, y: 560 }] },
      { id: 'w17', fromComponentId: 'm1', fromTerminalId: 'U2', toComponentId: 'km2_p', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 160, y: 500 }, { x: 160, y: 540 }, { x: 320, y: 540 }, { x: 320, y: 560 }] },
      { id: 'w18', fromComponentId: 'm1', fromTerminalId: 'V2', toComponentId: 'km2_p', toTerminalId: '5', wireType: 'control', waypoints: [{ x: 200, y: 500 }, { x: 200, y: 550 }, { x: 360, y: 550 }, { x: 360, y: 560 }] },
      // Star point shorting bar at KM2 bottom (2-4-6)
      { id: 'w19', fromComponentId: 'km2_p', fromTerminalId: '2', toComponentId: 'km2_p', toTerminalId: '4', wireType: 'N', waypoints: [{ x: 280, y: 640 }, { x: 280, y: 660 }, { x: 320, y: 660 }, { x: 320, y: 640 }] },
      { id: 'w20', fromComponentId: 'km2_p', fromTerminalId: '4', toComponentId: 'km2_p', toTerminalId: '6', wireType: 'N', waypoints: [{ x: 320, y: 660 }, { x: 360, y: 660 }, { x: 360, y: 640 }] },

      // Control circuit
      { id: 'w21', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 120 }, { x: 520, y: 120 }] },
      { id: 'w22', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control' },
      { id: 'w23', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control' },
      { id: 'w24', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 520, y: 300 }, { x: 620, y: 300 }, { x: 620, y: 320 }] },
      { id: 'w25', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w26', fromComponentId: 'km1_no', fromTerminalId: '14', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 620, y: 400 }, { x: 520, y: 400 }] },
      { id: 'w27', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'kt1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 520, y: 400 }, { x: 620, y: 400 }, { x: 620, y: 560 }] },

      // Star & Delta control branches
      { id: 'w28', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'kt1_nc', toTerminalId: '55', wireType: 'control', waypoints: [{ x: 620, y: 400 }, { x: 740, y: 400 }] },
      { id: 'w29', fromComponentId: 'kt1_nc', fromTerminalId: '56', toComponentId: 'km3_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w30', fromComponentId: 'km3_nc', fromTerminalId: '22', toComponentId: 'km2_c', toTerminalId: 'A1', wireType: 'control' },

      { id: 'w31', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'kt1_no', toTerminalId: '67', wireType: 'control', waypoints: [{ x: 740, y: 400 }, { x: 860, y: 400 }] },
      { id: 'w32', fromComponentId: 'kt1_no', fromTerminalId: '68', toComponentId: 'km2_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w33', fromComponentId: 'km2_nc', fromTerminalId: '22', toComponentId: 'km3_c', toTerminalId: 'A1', wireType: 'control' },

      // Neutral rail
      { id: 'w34', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 240, y: 120 }, { x: 240, y: 720 }, { x: 520, y: 720 }, { x: 520, y: 640 }] },
      { id: 'w35', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'kt1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 520, y: 720 }, { x: 620, y: 720 }, { x: 620, y: 640 }] },
      { id: 'w36', fromComponentId: 'kt1', fromTerminalId: 'A2', toComponentId: 'km2_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 620, y: 720 }, { x: 740, y: 720 }, { x: 740, y: 640 }] },
      { id: 'w37', fromComponentId: 'km2_c', fromTerminalId: 'A2', toComponentId: 'km3_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 740, y: 720 }, { x: 860, y: 720 }, { x: 860, y: 640 }] },
    ],
  },

  {
    id: 'heater_thermostat',
    titleAr: 'تحكم بسخان كهربائي عبر ثرموستات وحماية',
    subtitleAr: 'سخان صناعي 3 فاز مع منظم حرارة أوتوماتيكي ST1 ولمبات بيان',
    categoryAr: 'التسخين والحرارة',
    descriptionAr:
      'يعمل السخان E1 عند تشغيل القاطع والمفتاح SA1 ويفصل أوتوماتيكياً عند وصول الحرارة إلى الدرجة المضبوطة في الثرموستات ST1 (75°C) ثم يعود للعمل عند التبريد.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 220, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع السخان', x: 180, y: 200, rotation: 0, props: { initialOn: true } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'كنتاكتور السخان', x: 180, y: 340, rotation: 0, props: {} },
      { id: 'e1', type: 'heater_3ph', tag: 'E1', label: 'سخان 6kW', x: 180, y: 480, rotation: 0, props: { ratedPowerKw: 6 } },

      // Control
      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع تحكم', x: 480, y: 160, rotation: 0, props: { initialOn: true } },
      { id: 'sb_on', type: 'limit_switch_no', tag: 'S1', label: 'مفتاح تشغيل', x: 480, y: 260, rotation: 0, props: {} },
      { id: 'st1', type: 'thermostat', tag: 'ST1', label: 'ثرموستات 75°C', x: 480, y: 360, rotation: 0, props: { setpointTemp: 75 } },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف KM1', x: 480, y: 480, rotation: 0, props: {} },
      { id: 'hl_heat', type: 'pilot_lamp', tag: 'HL1', label: 'جاري التسخين', x: 600, y: 480, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'pv1', type: 'voltmeter', tag: 'PV1', label: 'جهد التغذية', x: 720, y: 480, rotation: 0, props: {} },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'e1', toTerminalId: 'U', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'e1', toTerminalId: 'V', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'e1', toTerminalId: 'W', wireType: 'L3' },

      // Control
      { id: 'w10', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 140, y: 120 }, { x: 480, y: 120 }] },
      { id: 'w11', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'sb_on', toTerminalId: '13', wireType: 'control' },
      { id: 'w12', fromComponentId: 'sb_on', fromTerminalId: '14', toComponentId: 'st1', toTerminalId: '1', wireType: 'control' },
      { id: 'w13', fromComponentId: 'st1', fromTerminalId: '2', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w14', fromComponentId: 'st1', fromTerminalId: '2', toComponentId: 'hl_heat', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 480, y: 420 }, { x: 600, y: 420 }] },
      { id: 'w15', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'pv1', toTerminalId: 'V1', wireType: 'control', waypoints: [{ x: 480, y: 200 }, { x: 720, y: 200 }] },

      // Neutral
      { id: 'w16', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 260, y: 120 }, { x: 260, y: 560 }, { x: 480, y: 560 }] },
      { id: 'w17', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'hl_heat', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 480, y: 560 }, { x: 600, y: 560 }] },
      { id: 'w18', fromComponentId: 'hl_heat', fromTerminalId: 'X2', toComponentId: 'pv1', toTerminalId: 'V2', wireType: 'N', waypoints: [{ x: 600, y: 560 }, { x: 720, y: 560 }] },
    ],
  },

  {
    id: 'sensor_counter',
    titleAr: 'خط إنتاج بحساس تقاربي وعداد نبضات (Counter)',
    subtitleAr: 'حساس B1 يرسل نبضات للعداد KC1 لإيقاف السير وإضاءة التنبيه بعد 5 قطع',
    categoryAr: 'الحساسات والعدادات',
    descriptionAr:
      'انقر على زر التشغيل SB2 ليدور محرك السير M1، ثم انقر على الحساس التقاربي B1 لمحاكاة مرور القطع؛ عند وصول العداد KC1 إلى 5 قطع يتوقف السير ويضيء الجرس/اللمبة.',
    components: [
      { id: 'sup', type: 'supply_1ph', tag: 'X1', label: 'مصدر 220V', x: 200, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع رئيسي', x: 160, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },

      // Conveyor motor control
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف', x: 340, y: 240, rotation: 0, props: {} },
      { id: 'kc1_nc', type: 'aux_nc', tag: 'KC1', label: 'إيقاف عند العدد', x: 340, y: 340, rotation: 0, props: {} },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'بدء السير', x: 340, y: 440, rotation: 0, props: {} },
      { id: 'km1_no', type: 'aux_no', tag: 'KM1', label: 'تثبيت', x: 440, y: 440, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف السير', x: 340, y: 560, rotation: 0, props: {} },
      { id: 'm1', type: 'motor_1ph', tag: 'M1', label: 'محرك السير', x: 440, y: 560, rotation: 0, props: { ratedPowerKw: 1.5 } },

      // Sensor & Counter
      { id: 'b1', type: 'proximity_sensor', tag: 'B1', label: 'حساس القطع', x: 600, y: 260, rotation: 0, props: {} },
      { id: 'sb_rst', type: 'pushbutton_no', tag: 'SB3', label: 'تصفير العداد', x: 700, y: 260, rotation: 0, props: {} },
      { id: 'kc1', type: 'counter', tag: 'KC1', label: 'عداد الإنتاج', x: 640, y: 420, rotation: 0, props: { presetCount: 5 } },
      { id: 'kc1_no', type: 'aux_no', tag: 'KC1', label: 'اكتمال العدد', x: 800, y: 420, rotation: 0, props: {} },
      { id: 'hl_done', type: 'pilot_lamp', tag: 'HL1', label: 'اكتمل الصندوق', x: 800, y: 560, rotation: 0, props: { lampColor: 'amber' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 160, y: 220 }, { x: 160, y: 180 }, { x: 340, y: 180 }] },
      { id: 'w3', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'kc1_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w4', fromComponentId: 'kc1_nc', fromTerminalId: '22', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control' },
      { id: 'w5', fromComponentId: 'kc1_nc', fromTerminalId: '22', toComponentId: 'km1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 340, y: 380 }, { x: 440, y: 380 }] },
      { id: 'w6', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w7', fromComponentId: 'km1_no', fromTerminalId: '14', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 440, y: 480 }, { x: 340, y: 480 }] },
      { id: 'w8', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'm1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 340, y: 500 }, { x: 440, y: 500 }] },

      // Sensor + Counter power & signals
      { id: 'w9', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'b1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 340, y: 180 }, { x: 580, y: 180 }] },
      { id: 'w10', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'sb_rst', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 580, y: 180 }, { x: 700, y: 180 }] },
      { id: 'w11', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'kc1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 580, y: 180 }, { x: 540, y: 180 }, { x: 540, y: 360 }, { x: 620, y: 360 }] },
      { id: 'w12', fromComponentId: 'b1', fromTerminalId: 'OUT', toComponentId: 'kc1', toTerminalId: 'CP', wireType: 'control', waypoints: [{ x: 600, y: 340 }, { x: 660, y: 340 }] },
      { id: 'w13', fromComponentId: 'sb_rst', fromTerminalId: '4', toComponentId: 'kc1', toTerminalId: 'R', wireType: 'control', waypoints: [{ x: 700, y: 480 }, { x: 660, y: 480 }] },

      // Done lamp
      { id: 'w14', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'kc1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 700, y: 180 }, { x: 800, y: 180 }] },
      { id: 'w15', fromComponentId: 'kc1_no', fromTerminalId: '14', toComponentId: 'hl_done', toTerminalId: 'X1', wireType: 'control' },

      // Neutral
      { id: 'w16', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 200, y: 120 }, { x: 200, y: 640 }, { x: 340, y: 640 }] },
      { id: 'w17', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'm1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 340, y: 640 }, { x: 440, y: 640 }] },
      { id: 'w18', fromComponentId: 'm1', fromTerminalId: 'N', toComponentId: 'kc1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 640 }, { x: 620, y: 640 }] },
      { id: 'w19', fromComponentId: 'kc1', fromTerminalId: 'A2', toComponentId: 'hl_done', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 620, y: 640 }, { x: 800, y: 640 }] },
      { id: 'w20', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'b1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 200, y: 140 }, { x: 620, y: 140 }] },
    ],
  },

  {
    id: 'fridge_nofrost',
    titleAr: 'دائرة ثلاجة نوفروست كاملة (تايمر + PTC + سخان إذابة)',
    subtitleAr: 'تحكم آلي بين التبريد (4) وإذابة الصقيع (2) مع ثرموديسك بايميتال وريلاي تقويم PTC',
    categoryAr: 'التكييف والتبريد',
    descriptionAr:
      'دائرة حقيقية لثلاجة نوفروست: عند التشغيل يغذي التايمر TD1 الضاغط COMP1 عبر ريلاي PTC ومروحة المبخر FE1؛ وعند انتهاء زمن التبريد يحول تلقائياً إلى سخان الإذابة ED1 عبر البايميتال BT1.',
    components: [
      { id: 'sup', type: 'supply_1ph', tag: 'X1', label: 'مصدر 220V', x: 160, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع الحماية', x: 120, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 10 } },
      { id: 'st1', type: 'thermostat', tag: 'ST1', label: 'ثرموستات الغرفة', x: 260, y: 200, rotation: 0, props: { setpointTemp: 30 } },
      { id: 'td1', type: 'defrost_timer', tag: 'TD1', label: 'تايمر الإذابة', x: 420, y: 260, rotation: 0, props: { coolSeconds: 10, defrostSeconds: 5 } },

      // Cooling leg (Pin 4)
      { id: 'comp1', type: 'compressor_1ph', tag: 'COMP1', label: 'ضاغط الثلاجة', x: 240, y: 460, rotation: 0, props: { ratedPowerKw: 0.35 } },
      { id: 'ptc1', type: 'ptc_relay', tag: 'KR1', label: 'ريلاي PTC', x: 300, y: 580, rotation: 0, props: {} },
      { id: 'fe1', type: 'evaporator_fan', tag: 'FE1', label: 'مروحة الفريزر', x: 400, y: 460, rotation: 0, props: { ratedPowerKw: 0.08 } },

      // Defrost leg (Pin 2)
      { id: 'bt1', type: 'bimetal_thermostat', tag: 'BT1', label: 'ثرموديسك 10°C', x: 560, y: 380, rotation: 0, props: { setpointTemp: 10 } },
      { id: 'ed1', type: 'defrost_heater', tag: 'ED1', label: 'سخان إذابة الصقيع', x: 560, y: 500, rotation: 0, props: { ratedPowerKw: 0.35 } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'st1', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 120, y: 260 }, { x: 200, y: 260 }, { x: 200, y: 140 }, { x: 260, y: 140 }] },
      { id: 'w3', fromComponentId: 'st1', fromTerminalId: '2', toComponentId: 'td1', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 260, y: 260 }, { x: 340, y: 260 }, { x: 340, y: 200 }, { x: 380, y: 200 }] },

      // Cooling output from pin 4
      { id: 'w4', fromComponentId: 'td1', fromTerminalId: '4', toComponentId: 'comp1', toTerminalId: 'C', wireType: 'L1', waypoints: [{ x: 400, y: 340 }, { x: 200, y: 340 }] },
      { id: 'w5', fromComponentId: 'td1', fromTerminalId: '4', toComponentId: 'fe1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 400, y: 340 }, { x: 400, y: 400 }] },

      // PTC relay between R and S
      { id: 'w6', fromComponentId: 'comp1', fromTerminalId: 'R', toComponentId: 'ptc1', toTerminalId: '1', wireType: 'N', waypoints: [{ x: 240, y: 520 }, { x: 280, y: 520 }] },
      { id: 'w7', fromComponentId: 'ptc1', fromTerminalId: '2', toComponentId: 'comp1', toTerminalId: 'S', wireType: 'control', waypoints: [{ x: 320, y: 520 }, { x: 280, y: 520 }] },

      // Defrost output from pin 2
      { id: 'w8', fromComponentId: 'td1', fromTerminalId: '2', toComponentId: 'bt1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 440, y: 320 }, { x: 560, y: 320 }] },
      { id: 'w9', fromComponentId: 'bt1', fromTerminalId: '2', toComponentId: 'ed1', toTerminalId: '1', wireType: 'control' },

      // Neutral return bus
      { id: 'w10', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'td1', toTerminalId: '1', wireType: 'N', waypoints: [{ x: 160, y: 120 }, { x: 420, y: 120 }] },
      { id: 'w11', fromComponentId: 'comp1', fromTerminalId: 'R', toComponentId: 'sup', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 240, y: 640 }, { x: 100, y: 640 }, { x: 100, y: 120 }, { x: 160, y: 120 }] },
      { id: 'w12', fromComponentId: 'fe1', fromTerminalId: 'N', toComponentId: 'comp1', toTerminalId: 'R', wireType: 'N', waypoints: [{ x: 400, y: 640 }, { x: 240, y: 640 }] },
      { id: 'w13', fromComponentId: 'ed1', fromTerminalId: '2', toComponentId: 'fe1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 560, y: 640 }, { x: 400, y: 640 }] },
    ],
  },

  {
    id: 'ac_split_system',
    titleAr: 'دائرة مكيف سبليت متكامل (ضاغط + مكثف + مروحتين + بلف عاكس)',
    subtitleAr: 'تشغيل الضاغط via الكنتاكتور ومكثف التشغيل مع قاطع الضغط HP/LP وصمام حار/بارد',
    categoryAr: 'التكييف والتبريد',
    descriptionAr:
      'انقر على مفتاح أمر التبريد S1 لتشغيل الضاغط COMP1 ومروحة المكثف FM1 عبر الكنتاكتور KM1؛ ويمكنك اختبار فصل الضغط عبر النقر على KP1 أو تفعيل التدفئة عبر بلف 4-Way VR1.',
    components: [
      { id: 'sup', type: 'supply_1ph', tag: 'X1', label: 'مصدر 220V', x: 180, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع المكيف 25A', x: 140, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },

      // Power Path
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'كونتاكتور الضاغط', x: 220, y: 300, rotation: 0, props: {} },
      { id: 'pa1', type: 'ammeter', tag: 'PA1', label: 'تيار الضاغط', x: 180, y: 420, rotation: 0, props: {} },
      { id: 'comp1', type: 'compressor_1ph', tag: 'COMP1', label: 'ضاغط روتاري 2.2kW', x: 220, y: 560, rotation: 0, props: { ratedPowerKw: 2.2 } },
      { id: 'cr1', type: 'run_capacitor', tag: 'CR1', label: 'مكثف تشغيل 45µF', x: 360, y: 560, rotation: 0, props: { capacitanceUf: 45 } },
      { id: 'fm1', type: 'condenser_fan', tag: 'FM1', label: 'مروحة المكثف', x: 380, y: 420, rotation: 0, props: { ratedPowerKw: 0.25 } },

      // Indoor & Control
      { id: 'fe1', type: 'evaporator_fan', tag: 'FE1', label: 'مروحة البلاور', x: 520, y: 300, rotation: 0, props: { ratedPowerKw: 0.15 } },
      { id: 'kp1', type: 'hp_lp_switch', tag: 'KP1', label: 'حماية الضغط HP/LP', x: 660, y: 200, rotation: 0, props: {} },
      { id: 's_cool', type: 'limit_switch_no', tag: 'S1', label: 'أمر التبريد (انقر)', x: 660, y: 320, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف KM1', x: 660, y: 460, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 's_heat', type: 'limit_switch_no', tag: 'S2', label: 'وضع التدفئة (4-Way)', x: 780, y: 320, rotation: 0, props: {} },
      { id: 'vr1', type: 'four_way_valve', tag: 'VR1', label: 'صمام عاكس 4-Way', x: 780, y: 460, rotation: 0, props: { coilVoltage: '220V AC' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 140, y: 240 }, { x: 200, y: 240 }] },
      { id: 'w3', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'pa1', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 200, y: 360 }, { x: 180, y: 360 }] },
      { id: 'w4', fromComponentId: 'pa1', fromTerminalId: '2', toComponentId: 'comp1', toTerminalId: 'C', wireType: 'L1', waypoints: [{ x: 180, y: 480 }, { x: 180, y: 500 }] },
      { id: 'w5', fromComponentId: 'pa1', fromTerminalId: '2', toComponentId: 'fm1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 180, y: 480 }, { x: 300, y: 480 }, { x: 300, y: 360 }, { x: 380, y: 360 }] },

      // Neutral to poles L2 -> comp1(R) -> cap -> S
      { id: 'w6', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'N', waypoints: [{ x: 180, y: 120 }, { x: 220, y: 120 }] },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'comp1', toTerminalId: 'R', wireType: 'N', waypoints: [{ x: 220, y: 480 }] },
      { id: 'w8', fromComponentId: 'comp1', fromTerminalId: 'R', toComponentId: 'cr1', toTerminalId: '1', wireType: 'N', waypoints: [{ x: 220, y: 500 }, { x: 340, y: 500 }] },
      { id: 'w9', fromComponentId: 'cr1', fromTerminalId: '2', toComponentId: 'comp1', toTerminalId: 'S', wireType: 'control', waypoints: [{ x: 380, y: 500 }, { x: 260, y: 500 }] },
      { id: 'w10', fromComponentId: 'fm1', fromTerminalId: 'N', toComponentId: 'comp1', toTerminalId: 'R', wireType: 'N', waypoints: [{ x: 380, y: 480 }, { x: 220, y: 480 }] },

      // Control circuit
      { id: 'w11', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'fe1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 140, y: 140 }, { x: 520, y: 140 }] },
      { id: 'w12', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'kp1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 520, y: 140 }, { x: 660, y: 140 }] },
      { id: 'w13', fromComponentId: 'kp1', fromTerminalId: '2', toComponentId: 's_cool', toTerminalId: '13', wireType: 'control' },
      { id: 'w14', fromComponentId: 's_cool', fromTerminalId: '14', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w15', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 's_heat', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 660, y: 140 }, { x: 780, y: 140 }] },
      { id: 'w16', fromComponentId: 's_heat', fromTerminalId: '14', toComponentId: 'vr1', toTerminalId: 'A1', wireType: 'control' },

      // Control neutral
      { id: 'w17', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'fe1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 280, y: 120 }, { x: 460, y: 120 }, { x: 460, y: 620 }, { x: 520, y: 620 }] },
      { id: 'w18', fromComponentId: 'fe1', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 520, y: 620 }, { x: 660, y: 620 }] },
      { id: 'w19', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'vr1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 660, y: 620 }, { x: 780, y: 620 }] },
    ],
  },

  {
    id: 'chiller_scroll_3ph',
    titleAr: 'دائرة ضاغط سكرول ثلاثي الطور 380V وصمام سولينويد (Chiller / Cold Room)',
    subtitleAr: 'تشغيل ضاغط Scroll 3~ مع أوفرلود وقاطع ضغط HP/LP وصمام سولينويد خط السائل ومروحة المكثف',
    categoryAr: 'التكييف والتبريد',
    descriptionAr:
      'دائرة احترافية لغرف التبريد ووحدات التشيلر: اضغط زر التشغيل SB2 لتفعيل صمام السولينويد YV1 ومروحة المكثف FM1 وضاغط السكرول COMP1 مع مراقبة قاطع الضغط KP1 والحماية الحرارية FR1.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 3~', x: 200, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع الضاغط 32A', x: 160, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 32 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'كنتاكتور الضاغط', x: 160, y: 300, rotation: 0, props: {} },
      { id: 'fr1_p', type: 'overload_power', tag: 'FR1', label: 'أوفرلود الضاغط', x: 160, y: 420, rotation: 0, props: { tripCurrent: 16 } },
      { id: 'comp1', type: 'compressor_3ph', tag: 'COMP1', label: 'ضاغط سكرول 5.5kW', x: 160, y: 560, rotation: 0, props: { ratedPowerKw: 5.5 } },

      // Control & Auxiliaries
      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع التحكم', x: 460, y: 160, rotation: 0, props: { initialOn: true, tripCurrent: 10 } },
      { id: 'fr1_nc', type: 'overload_nc', tag: 'FR1', label: 'حماية حرارية NC', x: 460, y: 260, rotation: 0, props: {} },
      { id: 'kp1', type: 'hp_lp_switch', tag: 'KP1', label: 'قاطع ضغط HP/LP', x: 460, y: 360, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف', x: 460, y: 460, rotation: 0, props: {} },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل', x: 460, y: 560, rotation: 0, props: {} },
      { id: 'km1_no', type: 'aux_no', tag: 'KM1', label: 'تثبيت', x: 580, y: 560, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف KM1', x: 460, y: 680, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'yv1', type: 'solenoid_valve', tag: 'YV1', label: 'صمام السولينويد', x: 580, y: 680, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'fm1', type: 'condenser_fan', tag: 'FM1', label: 'مروحة المكثف', x: 700, y: 680, rotation: 0, props: { ratedPowerKw: 0.45 } },
      { id: 'hl1', type: 'pilot_lamp', tag: 'HL1', label: 'تشغيل التبريد', x: 820, y: 680, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w10', fromComponentId: 'fr1_p', fromTerminalId: '2', toComponentId: 'comp1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w11', fromComponentId: 'fr1_p', fromTerminalId: '4', toComponentId: 'comp1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w12', fromComponentId: 'fr1_p', fromTerminalId: '6', toComponentId: 'comp1', toTerminalId: 'W1', wireType: 'L3' },

      // Control chain
      { id: 'w13', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 120 }, { x: 460, y: 120 }] },
      { id: 'w14', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'fr1_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'w15', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'kp1', toTerminalId: '1', wireType: 'control' },
      { id: 'w16', fromComponentId: 'kp1', fromTerminalId: '2', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control' },
      { id: 'w17', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control' },
      { id: 'w18', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 460, y: 500 }, { x: 580, y: 500 }] },
      { id: 'w19', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w20', fromComponentId: 'km1_no', fromTerminalId: '14', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 580, y: 600 }, { x: 460, y: 600 }] },
      { id: 'w21', fromComponentId: 'km1_c', fromTerminalId: 'A1', toComponentId: 'yv1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 460, y: 620 }, { x: 580, y: 620 }] },
      { id: 'w22', fromComponentId: 'yv1', fromTerminalId: 'A1', toComponentId: 'fm1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 580, y: 620 }, { x: 700, y: 620 }] },
      { id: 'w23', fromComponentId: 'fm1', fromTerminalId: 'L', toComponentId: 'hl1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 700, y: 620 }, { x: 820, y: 620 }] },

      // Neutral bus
      { id: 'w24', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 240, y: 120 }, { x: 320, y: 120 }, { x: 320, y: 740 }, { x: 460, y: 740 }] },
      { id: 'w25', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'yv1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 460, y: 740 }, { x: 580, y: 740 }] },
      { id: 'w26', fromComponentId: 'yv1', fromTerminalId: 'A2', toComponentId: 'fm1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 580, y: 740 }, { x: 700, y: 740 }] },
      { id: 'w27', fromComponentId: 'fm1', fromTerminalId: 'N', toComponentId: 'hl1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 700, y: 740 }, { x: 820, y: 740 }] },
    ],
  },

  {
    id: 'pneumatic_auto_cycle',
    titleAr: 'نظام نيوماتيك أوتوماتيكي (ضاغط + خزان + صمام 5/2 + أسطوانة مزدوجة)',
    subtitleAr: 'حركة ترددية تلقائية A+ A- عبر حساسات نهاية الشوط SQ1/SQ2 مع وحدة خدمة FRL وقاطع ضغط الخزان',
    categoryAr: 'النيوماتيك والهيدروليك',
    descriptionAr:
      'ابدأ المحاكاة ليعمل الضاغط ACMP1 حتى يمتلئ الخزان ATK1 عند 7.5 بار، ثم اضغط زر التشغيل SB2 لتعمل الأسطوانة CYL1 بحركة ترددية مستمرة عبر صمام 5/2 المزدوج YV1 ومفاتيح الشوط SQ1/SQ2.',
    components: [
      { id: 'sup1', type: 'supply_1ph', tag: 'X1', label: 'تغذية 220V', x: 140, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع الضاغط', x: 100, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'ps1', type: 'pressure_switch', tag: 'PS1', label: 'أوتوماتيك ضغط', x: 120, y: 280, rotation: 0, props: { setPressureBar: 7.5, switchMode: 'nc_high' } },
      { id: 'acmp1', type: 'air_compressor', tag: 'ACMP1', label: 'ضاغط هواء', x: 180, y: 400, rotation: 0, props: { maxPressureBar: 8 } },
      { id: 'atk1', type: 'air_tank', tag: 'ATK1', label: 'خزان هواء', x: 380, y: 400, rotation: 0, props: { maxPressureBar: 10 } },
      { id: 'frl1', type: 'frl_unit', tag: 'FRL1', label: 'وحدة FRL', x: 560, y: 400, rotation: 0, props: { setPressureBar: 6 } },
      { id: 'pg1', type: 'pressure_gauge', tag: 'PG1', label: 'مقياس ضغط', x: 560, y: 260, rotation: 0, props: { maxPressureBar: 12 } },
      { id: 'yv1', type: 'valve_5_2_dbl', tag: 'YV1', label: 'صمام 5/2 مزدوج', x: 780, y: 380, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'fc1', type: 'flow_control_valve', tag: 'FC1', label: 'خانق سرعة', x: 760, y: 240, rotation: 0, props: { flowPct: 65 } },
      { id: 'cyl1', type: 'cylinder_double', tag: 'CYL1', label: 'أسطوانة مزدوجة', x: 840, y: 120, rotation: 0, props: { boreMm: 50, strokeMm: 250 } },

      // 24V Control Circuit
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 140, y: 540, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف الدورة', x: 140, y: 660, rotation: 0, props: {} },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل تلقائي', x: 260, y: 660, rotation: 0, props: {} },
      { id: 'k1_no1', type: 'aux_no', tag: 'K1', label: 'تثبيت', x: 360, y: 660, rotation: 0, props: {} },
      { id: 'k1_c', type: 'relay_coil', tag: 'K1', label: 'ريلاي التشغيل', x: 260, y: 780, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'k1_no2', type: 'aux_no', tag: 'K1', label: 'أمر الدورة', x: 520, y: 600, rotation: 0, props: {} },
      { id: 'sq1', type: 'limit_switch_no', tag: 'SQ1', label: 'نهاية الرجوع', x: 640, y: 600, rotation: 0, props: { linkedCylinderTag: 'CYL1', triggerAt: 'retracted' } },
      { id: 'sq2', type: 'limit_switch_no', tag: 'SQ2', label: 'نهاية التمدد', x: 880, y: 600, rotation: 0, props: { linkedCylinderTag: 'CYL1', triggerAt: 'extended' } },
    ],
    wires: [
      // Compressor 220V supply via pressure switch
      { id: 'w1', fromComponentId: 'sup1', fromTerminalId: 'L', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'ps1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'ps1', fromTerminalId: '2', toComponentId: 'acmp1', toTerminalId: 'L', wireType: 'L1' },
      { id: 'w4', fromComponentId: 'sup1', fromTerminalId: 'N', toComponentId: 'acmp1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 180, y: 120 }, { x: 220, y: 120 }, { x: 220, y: 340 }, { x: 180, y: 340 }] },

      // Pneumatic lines
      { id: 'w5', fromComponentId: 'acmp1', fromTerminalId: 'P', toComponentId: 'atk1', toTerminalId: 'IN', wireType: 'pneumatic' },
      { id: 'w6', fromComponentId: 'atk1', fromTerminalId: 'OUT', toComponentId: 'ps1', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 460, y: 400 }, { x: 460, y: 340 }, { x: 120, y: 340 }] },
      { id: 'w7', fromComponentId: 'atk1', fromTerminalId: 'OUT', toComponentId: 'frl1', toTerminalId: 'IN', wireType: 'pneumatic' },
      { id: 'w8', fromComponentId: 'frl1', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 640, y: 400 }, { x: 640, y: 320 }, { x: 560, y: 320 }] },
      { id: 'w9', fromComponentId: 'frl1', fromTerminalId: 'OUT', toComponentId: 'yv1', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 640, y: 400 }, { x: 640, y: 460 }, { x: 760, y: 460 }] },
      { id: 'w10', fromComponentId: 'yv1', fromTerminalId: 'A', toComponentId: 'fc1', toTerminalId: 'IN', wireType: 'pneumatic' },
      { id: 'w11', fromComponentId: 'fc1', fromTerminalId: 'OUT', toComponentId: 'cyl1', toTerminalId: 'A', wireType: 'pneumatic' },
      { id: 'w12', fromComponentId: 'yv1', fromTerminalId: 'B', toComponentId: 'cyl1', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 800, y: 200 }, { x: 880, y: 200 }] },

      // 24V DC Control logic
      { id: 'w13', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control' },
      { id: 'w14', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 140, y: 700 }, { x: 260, y: 700 }, { x: 260, y: 620 }] },
      { id: 'w15', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'k1_no1', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 260, y: 620 }, { x: 360, y: 620 }] },
      { id: 'w16', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'k1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w17', fromComponentId: 'k1_no1', fromTerminalId: '14', toComponentId: 'k1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 360, y: 720 }, { x: 260, y: 720 }] },
      { id: 'w18', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'k1_no2', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 120, y: 580 }, { x: 460, y: 580 }, { x: 460, y: 560 }, { x: 520, y: 560 }] },
      { id: 'w19', fromComponentId: 'k1_no2', fromTerminalId: '14', toComponentId: 'sq1', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 520, y: 640 }, { x: 580, y: 640 }, { x: 580, y: 560 }, { x: 640, y: 560 }] },
      { id: 'w20', fromComponentId: 'k1_no2', fromTerminalId: '14', toComponentId: 'sq2', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 580, y: 560 }, { x: 880, y: 560 }] },
      { id: 'w21', fromComponentId: 'sq1', fromTerminalId: '14', toComponentId: 'yv1', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 640, y: 660 }, { x: 700, y: 660 }, { x: 700, y: 340 }, { x: 720, y: 340 }] },
      { id: 'w22', fromComponentId: 'sq2', fromTerminalId: '14', toComponentId: 'yv1', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 880, y: 660 }, { x: 920, y: 660 }, { x: 920, y: 340 }, { x: 840, y: 340 }] },

      // 24V 0V Negative bus
      { id: 'w23', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'k1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 160, y: 840 }, { x: 260, y: 840 }] },
      { id: 'w24', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'yv1', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 160, y: 840 }, { x: 720, y: 840 }] },
      { id: 'w25', fromComponentId: 'yv1', fromTerminalId: 'Y1B', toComponentId: 'yv1', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 720, y: 460 }, { x: 840, y: 460 }] },
    ],
  },

  {
    id: 'hydraulic_press_160bar',
    titleAr: 'دائرة مكبس هيدروليكي صناعي 160 بار (مضخة + خزان + صمام 4/3)',
    subtitleAr: 'وحدة ضخ هيدروليكية مع صمام تنفيس الأمان PRV ومجمع طاقة هيدروليكي وأسطوانة ضغط ثقيل 100mm',
    categoryAr: 'النيوماتيك والهيدروليك',
    descriptionAr:
      'شغل المحاكاة لتشغيل المضخة الهيدروليكية PMP1، ثم اضغط زر التمدد SB_EXT لدفع أسطوانة المكبس بقوة تفوق 100 كيلو نيوتن مع حماية صمام الأمان PRV1 عند 140 بار، واضغط SB_RET لإرجاع المكبس.',
    components: [
      { id: 'sup1', type: 'supply_1ph', tag: 'X1', label: 'تغذية 220V', x: 140, y: 80, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع المضخة', x: 100, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'pmp1', type: 'hydraulic_pump', tag: 'PMP1', label: 'مضخة هيدروليك', x: 180, y: 320, rotation: 0, props: { maxPressureBar: 160 } },
      { id: 'htk1', type: 'hydraulic_tank', tag: 'HTK1', label: 'خزان الزيت', x: 180, y: 480, rotation: 0, props: {} },
      { id: 'prv1', type: 'pressure_relief_valve', tag: 'PRV1', label: 'صمام أمان 140b', x: 360, y: 420, rotation: 0, props: { setPressureBar: 140 } },
      { id: 'pg1', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة الضغط', x: 360, y: 240, rotation: 0, props: { maxPressureBar: 250 } },
      { id: 'acc1', type: 'hydraulic_accumulator', tag: 'ACC1', label: 'مجمع هيدروليكي', x: 480, y: 400, rotation: 0, props: { maxPressureBar: 200 } },
      { id: 'hv1', type: 'valve_4_3_hyd', tag: 'HV1', label: 'صمام 4/3 مغلق الوسط', x: 660, y: 320, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'cyl1', type: 'cylinder_double', tag: 'CYL1', label: 'أسطوانة المكبس 100mm', x: 680, y: 140, rotation: 0, props: { boreMm: 100, strokeMm: 300 } },

      // 24V Control
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 460, y: 560, rotation: 0, props: {} },
      { id: 'sb_ext', type: 'pushbutton_no', tag: 'SB_EXT', label: 'تمدد المكبس', x: 600, y: 560, rotation: 0, props: {} },
      { id: 'sb_ret', type: 'pushbutton_no', tag: 'SB_RET', label: 'رجوع المكبس', x: 740, y: 560, rotation: 0, props: {} },
    ],
    wires: [
      // Electrical pump supply
      { id: 'w1', fromComponentId: 'sup1', fromTerminalId: 'L', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'pmp1', toTerminalId: 'L', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sup1', fromTerminalId: 'N', toComponentId: 'pmp1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 180, y: 120 }, { x: 220, y: 120 }, { x: 220, y: 260 }, { x: 180, y: 260 }] },

      // Hydraulic oil piping
      { id: 'w4', fromComponentId: 'htk1', fromTerminalId: 'OUT', toComponentId: 'pmp1', toTerminalId: 'T', wireType: 'hydraulic' },
      { id: 'w5', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'prv1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 220, y: 380 }, { x: 360, y: 380 }] },
      { id: 'w6', fromComponentId: 'prv1', fromTerminalId: 'T', toComponentId: 'htk1', toTerminalId: 'RET', wireType: 'hydraulic', waypoints: [{ x: 360, y: 480 }, { x: 280, y: 480 }, { x: 280, y: 420 }, { x: 220, y: 420 }] },
      { id: 'w7', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 280, y: 380 }, { x: 280, y: 280 }, { x: 360, y: 280 }] },
      { id: 'w8', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'acc1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 280, y: 380 }, { x: 480, y: 380 }, { x: 480, y: 440 }] },
      { id: 'w9', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'hv1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 480, y: 380 }, { x: 640, y: 380 }] },
      { id: 'w10', fromComponentId: 'hv1', fromTerminalId: 'T', toComponentId: 'htk1', toTerminalId: 'RET', wireType: 'hydraulic', waypoints: [{ x: 680, y: 480 }, { x: 280, y: 480 }, { x: 280, y: 420 }, { x: 220, y: 420 }] },
      { id: 'w11', fromComponentId: 'hv1', fromTerminalId: 'A', toComponentId: 'cyl1', toTerminalId: 'A', wireType: 'hydraulic', waypoints: [{ x: 640, y: 240 }, { x: 620, y: 240 }] },
      { id: 'w12', fromComponentId: 'hv1', fromTerminalId: 'B', toComponentId: 'cyl1', toTerminalId: 'B', wireType: 'hydraulic', waypoints: [{ x: 680, y: 240 }, { x: 720, y: 240 }] },

      // 24V Valve Control
      { id: 'w13', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_ext', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 440, y: 600 }, { x: 440, y: 500 }, { x: 600, y: 500 }] },
      { id: 'w14', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_ret', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 600, y: 500 }, { x: 740, y: 500 }] },
      { id: 'w15', fromComponentId: 'sb_ext', fromTerminalId: '4', toComponentId: 'hv1', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 600, y: 620 }, { x: 560, y: 620 }, { x: 560, y: 280 }, { x: 600, y: 280 }] },
      { id: 'w16', fromComponentId: 'sb_ret', fromTerminalId: '4', toComponentId: 'hv1', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 740, y: 620 }, { x: 780, y: 620 }, { x: 780, y: 280 }, { x: 720, y: 280 }] },
      { id: 'w17', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hv1', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 480, y: 640 }, { x: 600, y: 640 }, { x: 600, y: 360 }] },
      { id: 'w18', fromComponentId: 'hv1', fromTerminalId: 'Y1B', toComponentId: 'hv1', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 600, y: 440 }, { x: 720, y: 440 }] },
    ],
  },

  // === 11. STEAM BOILER WITH DIESEL BURNER & FLAME SENSOR ===
  {
    id: 'steam_boiler_diesel',
    titleAr: 'غلاية بخار صناعية أوتوماتيكية بنظام الديزل والشعلة',
    subtitleAr: 'شعلة احتراق + حساس كشف اللهب UV + مضخة ديزل + مروحة هواء قسري + خزان وقود',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'نظام متكامل لغلاية بخار صناعية: شعلة احتراق ديزل أوتوماتيكية مع مراقبة اللهب بحساس الأشعة فوق البنفسجية UV، مضخة تغذية ديزل بضغط عالٍ، مروحة دفع هواء الاحتراق القسري، وخزان ديزل مع حماية المستوى لمنع تشغيل المضخة فارغة.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر رئيسي 380V', x: 200, y: 70, rotation: 0, props: {} },
      { id: 'q_pmp', type: 'mcb_3p', tag: 'Q1', label: 'قاطع مضخة الديزل', x: 140, y: 170, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'p_dsl', type: 'diesel_pump', tag: 'P_DSL', label: 'مضخة وقود الديزل', x: 140, y: 290, rotation: 0, props: {} },
      { id: 'q_blw', type: 'mcb_3p', tag: 'Q2', label: 'قاطع مروحة الهواء', x: 320, y: 170, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'blow', type: 'air_blower', tag: 'BLOW', label: 'مروحة دفع الهواء', x: 320, y: 290, rotation: 0, props: {} },
      { id: 'tank', type: 'fuel_tank', tag: 'TANK', label: 'خزان ديزل رئيسي', x: 140, y: 460, rotation: 0, props: {} },
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q3', label: 'قاطع تحكم الشعلة', x: 520, y: 140, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'burn', type: 'burner_flame', tag: 'BURN', label: 'شعلة الغلاية (Burner)', x: 520, y: 290, rotation: 0, props: {} },
      { id: 'fs', type: 'flame_sensor', tag: 'FS', label: 'حساس كشف اللهب UV', x: 740, y: 290, rotation: 0, props: {} },
      { id: 'sb_stop', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف الغلاية', x: 520, y: 460, rotation: 0, props: {} },
      { id: 'sb_start', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل الشعلة', x: 640, y: 460, rotation: 0, props: {} },
      { id: 'hl_flm', type: 'pilot_lamp', tag: 'HL1', label: 'بيان اللهب نشط', x: 760, y: 460, rotation: 0, props: { lampColor: 'amber' } },
    ],
    wires: [
      // Diesel Pump Power
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_pmp', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q_pmp', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q_pmp', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q_pmp', fromTerminalId: '2', toComponentId: 'p_dsl', toTerminalId: 'U', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q_pmp', fromTerminalId: '4', toComponentId: 'p_dsl', toTerminalId: 'V', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q_pmp', fromTerminalId: '6', toComponentId: 'p_dsl', toTerminalId: 'W', wireType: 'L3' },

      // Blower Fan Power
      { id: 'w7', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_blw', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 120, y: 110 }, { x: 300, y: 110 }] },
      { id: 'w8', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q_blw', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 160, y: 120 }, { x: 320, y: 120 }] },
      { id: 'w9', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q_blw', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 200, y: 130 }, { x: 340, y: 130 }] },
      { id: 'w10', fromComponentId: 'q_blw', fromTerminalId: '2', toComponentId: 'blow', toTerminalId: 'U', wireType: 'L1' },
      { id: 'w11', fromComponentId: 'q_blw', fromTerminalId: '4', toComponentId: 'blow', toTerminalId: 'V', wireType: 'L2' },
      { id: 'w12', fromComponentId: 'q_blw', fromTerminalId: '6', toComponentId: 'blow', toTerminalId: 'W', wireType: 'L3' },

      // Piping: Fuel Tank -> Pump -> Burner
      { id: 'w13', fromComponentId: 'tank', fromTerminalId: 'SUPPLY', toComponentId: 'p_dsl', toTerminalId: 'IN_FUEL', wireType: 'hydraulic' },
      { id: 'w14', fromComponentId: 'p_dsl', fromTerminalId: 'OUT_FUEL', toComponentId: 'burn', toTerminalId: 'FUEL_IN', wireType: 'hydraulic', waypoints: [{ x: 185, y: 350 }, { x: 470, y: 350 }] },
      // Air Duct: Blower -> Burner
      { id: 'w15', fromComponentId: 'blow', fromTerminalId: 'AIR_OUT', toComponentId: 'burn', toTerminalId: 'AIR_IN', wireType: 'pneumatic', waypoints: [{ x: 320, y: 370 }, { x: 570, y: 370 }] },

      // Optical Flame Sensor Feedback
      { id: 'w16', fromComponentId: 'fs', fromTerminalId: 'SIG', toComponentId: 'burn', toTerminalId: 'FLAME_IN', wireType: 'control', waypoints: [{ x: 765, y: 250 }, { x: 570, y: 250 }] },

      // Burner 220V Control Sequence
      { id: 'w17', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 110 }, { x: 520, y: 110 }] },
      { id: 'w18', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'sb_stop', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 520, y: 180 }, { x: 440, y: 180 }, { x: 440, y: 460 }] },
      { id: 'w19', fromComponentId: 'sb_stop', fromTerminalId: '2', toComponentId: 'sb_start', toTerminalId: '3', wireType: 'control' },
      { id: 'w20', fromComponentId: 'sb_start', fromTerminalId: '4', toComponentId: 'burn', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 640, y: 520 }, { x: 470, y: 520 }, { x: 470, y: 235 }] },
      { id: 'w21', fromComponentId: 'burn', fromTerminalId: 'IGN', toComponentId: 'hl_flm', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 535, y: 220 }, { x: 760, y: 220 }, { x: 760, y: 420 }] },

      // Neutral Return
      { id: 'w22', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'burn', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 240, y: 90 }, { x: 500, y: 90 }, { x: 500, y: 235 }] },
      { id: 'w23', fromComponentId: 'burn', fromTerminalId: 'N', toComponentId: 'hl_flm', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 500, y: 90 }, { x: 800, y: 90 }, { x: 800, y: 500 }, { x: 760, y: 500 }] },
      { id: 'w24', fromComponentId: 'burn', fromTerminalId: 'N', toComponentId: 'fs', toTerminalId: 'GND', wireType: 'N', waypoints: [{ x: 500, y: 90 }, { x: 740, y: 90 }, { x: 740, y: 325 }] },
    ],
  },

  // === 12. MECHATRONICS SMART PLC & HMI CONVEYOR SORTER ===
  {
    id: 'plc_conveyor_sorter',
    titleAr: 'نظام ميكاترونكس ذكي بـ PLC وشاشة HMI وسير فرز',
    subtitleAr: 'وحدة PLC S7-1200 + شاشة HMI + حساس تقاربي + أسطوانة نيوماتيك لفرز المنتجات',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'محطة فرز ميكاترونكس صناعية: وحدة PLC مبرمجة تقرأ إشارة حساس التقارب (Proximity Sensor) عند وصول القطعة على خط الإنتاج، وتشغل محرك السير KM1 ثم تطلق أسطوانة النيوماتيك لدفع القطعة، مع ربط كامل مع شاشة لمس HMI وحاسوب برمجة PG/PC.',
    components: [
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 160, y: 90, rotation: 0, props: {} },
      { id: 'plc', type: 'plc_cpu', tag: 'PLC1', label: 'وحدة التحكم PLC CPU', x: 440, y: 220, rotation: 0, props: { runMode: true } },
      { id: 'hmi', type: 'hmi_touch', tag: 'HMI1', label: 'شاشة اللمس الصناعية', x: 740, y: 160, rotation: 0, props: {} },
      { id: 'pc', type: 'programming_pc', tag: 'PC1', label: 'محطة البرمجة TIA', x: 940, y: 160, rotation: 0, props: {} },
      { id: 'prox', type: 'proximity_sensor', tag: 'B1', label: 'حساس كشف القطع', x: 160, y: 260, rotation: 0, props: {} },
      { id: 'sb_run', type: 'pushbutton_no', tag: 'SB1', label: 'تشغيل الخط', x: 160, y: 380, rotation: 0, props: {} },
      { id: 'estop', type: 'estop_nc', tag: 'ES1', label: 'طوارئ الخط', x: 160, y: 500, rotation: 0, props: {} },
      { id: 'km_conv', type: 'contactor_coil', tag: 'KM1', label: 'سير النقل', x: 400, y: 460, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'v_push', type: 'valve_5_2_sol', tag: 'YV1', label: 'صمام فرز القطع', x: 620, y: 460, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'cyl_sort', type: 'cylinder_double', tag: 'CYL1', label: 'أسطوانة ذراع الفرز', x: 840, y: 460, rotation: 0, props: { strokeMm: 150 } },
      { id: 'hl_run', type: 'pilot_lamp', tag: 'HL1', label: 'بيان التشغيل', x: 400, y: 590, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      // 24V Supply to PLC CPU Power
      { id: 'w1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc', toTerminalId: 'L+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc', toTerminalId: 'M', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 160, y: 150 }, { x: 320, y: 150 }, { x: 320, y: 320 }, { x: 380, y: 320 }] },

      // Digital Inputs (DI) Wiring
      { id: 'w4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_run', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 120, y: 130 }, { x: 120, y: 340 }, { x: 160, y: 340 }] },
      { id: 'w5', fromComponentId: 'sb_run', fromTerminalId: '4', toComponentId: 'plc', toTerminalId: 'I0.0', wireType: 'control', waypoints: [{ x: 160, y: 420 }, { x: 260, y: 420 }, { x: 260, y: 140 }, { x: 410, y: 140 }] },
      { id: 'w6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'estop', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 130 }, { x: 120, y: 460 }, { x: 160, y: 460 }] },
      { id: 'w7', fromComponentId: 'estop', fromTerminalId: '2', toComponentId: 'plc', toTerminalId: 'I0.1', wireType: 'control', waypoints: [{ x: 160, y: 540 }, { x: 280, y: 540 }, { x: 280, y: 150 }, { x: 430, y: 150 }] },

      // Proximity Sensor Wiring
      { id: 'w8', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'prox', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 140, y: 130 }, { x: 140, y: 220 }] },
      { id: 'w9', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'prox', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 180, y: 130 }, { x: 180, y: 220 }] },
      { id: 'w10', fromComponentId: 'prox', fromTerminalId: 'OUT', toComponentId: 'plc', toTerminalId: 'I0.2', wireType: 'control', waypoints: [{ x: 160, y: 300 }, { x: 300, y: 300 }, { x: 300, y: 160 }, { x: 450, y: 160 }] },

      // Digital Outputs (DO) Wiring
      { id: 'w11', fromComponentId: 'plc', fromTerminalId: 'Q0.0', toComponentId: 'km_conv', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w12', fromComponentId: 'plc', fromTerminalId: 'Q0.1', toComponentId: 'v_push', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 440, y: 320 }, { x: 580, y: 320 }] },
      { id: 'w13', fromComponentId: 'km_conv', fromTerminalId: 'A1', toComponentId: 'hl_run', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 400, y: 500 }, { x: 400, y: 550 }] },

      // DC 0V Common Return for Coils & Lamp
      { id: 'w14', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km_conv', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 200, y: 130 }, { x: 200, y: 500 }, { x: 400, y: 500 }] },
      { id: 'w15', fromComponentId: 'km_conv', toComponentId: 'v_push', fromTerminalId: 'A2', toTerminalId: 'A2', wireType: 'N' },
      { id: 'w16', fromComponentId: 'km_conv', toComponentId: 'hl_run', fromTerminalId: 'A2', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 400, y: 500 }, { x: 400, y: 630 }] },

      // Pneumatic Piping to Sorter Cylinder
      { id: 'w17', fromComponentId: 'v_push', fromTerminalId: 'A', toComponentId: 'cyl_sort', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 620, y: 400 }, { x: 780, y: 400 }, { x: 780, y: 500 }] },
      { id: 'w18', fromComponentId: 'v_push', fromTerminalId: 'B', toComponentId: 'cyl_sort', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 660, y: 400 }, { x: 880, y: 400 }, { x: 880, y: 500 }] },

      // HMI and Programming PC Power and Ethernet
      { id: 'w19', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'hmi', toTerminalId: '24V+', wireType: 'control', waypoints: [{ x: 160, y: 50 }, { x: 695, y: 50 }] },
      { id: 'w20', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hmi', toTerminalId: '0V', wireType: 'N', waypoints: [{ x: 180, y: 40 }, { x: 740, y: 40 }] },
      { id: 'w21', fromComponentId: 'hmi', fromTerminalId: 'ETH', toComponentId: 'pc', toTerminalId: 'ETH', wireType: 'control', waypoints: [{ x: 785, y: 240 }, { x: 940, y: 240 }] },
    ],
  },

  // === 13. SMART PLC INTEGRATED AUTOMATION STATION (3 LANGUAGES, SCREENS, CLOCKS & PC) ===
  {
    id: 'plc_all_languages_station',
    titleAr: 'محطة أتمتة PLC متكاملة بجميع اللغات والشاشات والساعات',
    subtitleAr: 'PLC سيمنز + شاشة HMI + شاشة رقمية + ساعة توقيت RTC + عداد ساعات تشغيل + كمبيوتر SCADA',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'نظام أتمتة صناعي متكامل يجمع وحدة PLC مبرمجة تدعم اللغات الثلاث (LAD السلمي، FBD كتل الدوال، ST النص المهيكل) مع شاشة لمس HMI تفاعلية، شاشة قياس رقمية Digital Panel Display، ساعة توقيت مبرمجة RTC Time Clock، عداد ساعات التشغيل التراكمي Hour Meter، ومحطة برمجة SCADA PC مع محرك وسير وصمام.',
    components: [
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 120, y: 90, rotation: 0, props: {} },
      {
        id: 'plc1',
        type: 'plc_cpu',
        tag: 'PLC1',
        label: 'معالج Siemens S7-1200',
        x: 440,
        y: 220,
        rotation: 0,
        props: {
          runMode: 'run',
          plcBrand: 'siemens_s7_1200',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'siemens_s7_1200',
            rungs: [
              {
                id: 'r1',
                comment: 'تشغيل وحافظ ذاتي عبر زر اللوحة I0.0 أو شاشة HMI M0 مع أولوية الإيقاف',
                contacts: [
                  { id: 'c1', kind: 'NO', operand: 'I0.0' },
                  { id: 'c2', kind: 'NC', operand: 'I0.1' },
                  { id: 'c2m', kind: 'NC', operand: 'M1' },
                ],
                orBranch: [
                  { id: 'c4', kind: 'NO', operand: 'M0' },
                  { id: 'c4_s1', kind: 'NC', operand: 'I0.1' },
                  { id: 'c4_m1', kind: 'NC', operand: 'M1' },
                ],
                coil: { kind: 'SET', operand: 'Q0.0' },
              },
              {
                id: 'r1_rst',
                comment: 'إيقاف فوري للمحرك عبر زر I0.1 أو شاشة HMI M1',
                contacts: [{ id: 'c_rst1', kind: 'NO', operand: 'I0.1' }],
                orBranch: [{ id: 'c_rst2', kind: 'NO', operand: 'M1' }],
                coil: { kind: 'RESET', operand: 'Q0.0' },
              },
              {
                id: 'r2',
                comment: 'مؤقت تشغيل TON لمدة 3 ثوان لتفعيل صمام الفرز ومصباح البيان',
                contacts: [{ id: 'c5', kind: 'NO', operand: 'Q0.0' }],
                coil: { kind: 'TON', operand: 'T0', preset: 3 },
              },
              {
                id: 'r3',
                comment: 'مخرج المؤقت يغذي صمام الفرز Q0.1',
                contacts: [{ id: 'c6', kind: 'TIMER_Q', operand: 'T0' }],
                coil: { kind: 'COIL', operand: 'Q0.1' },
              },
              {
                id: 'r4',
                comment: 'إشارة ساعة التوقيت المجدولة I0.3 لتفعيل وضع الأتمتة المتقدم M2',
                contacts: [{ id: 'c7', kind: 'NO', operand: 'I0.3' }],
                coil: { kind: 'COIL', operand: 'M2' },
              },
            ],
            fbdBlocks: [
              { id: 'b1', type: 'OR', in1: 'I0.0', in2: 'M0' },
              { id: 'b2', type: 'NOT', in1: 'I0.1' },
              { id: 'b3', type: 'AND', in1: 'b1', in2: 'b2', outputTag: 'Q0.0' },
              { id: 'b4', type: 'TON', in1: 'Q0.0', preset: 3, outputTag: 'Q0.1' },
            ],
            stCode: `(* برنامج محطة الأتمتة الذكية — يدعم LAD و FBD و ST *)
(* التحكم عبر اللوحة وأزرار HMI اللمسية *)

IF (I0.0 OR M0) AND NOT (I0.1 OR M1) THEN
    Q0.0 := TRUE;  (* تشغيل المحرك الرئيسي *)
ELSIF (I0.1 OR M1) THEN
    Q0.0 := FALSE; (* إيقاف فوري *)
END_IF;

(* مؤقت تشغيل TON لمدة 3 ثوان لتشغيل مخرج الفرز Q0.1 *)
TON(IN := Q0.0, PT := 3.0, Q => Q0.1);

(* تفعيل علامة الأتمتة عند إغلاق تلامس ساعة التوقيت *)
IF I0.3 THEN
    M2 := TRUE;
ELSE
    M2 := FALSE;
END_IF;`,
          },
        },
      },
      { id: 'hmi1', type: 'hmi_touch', tag: 'HMI1', label: 'شاشة اللمس 7" الصناعية', x: 740, y: 150, rotation: 0, props: {} },
      { id: 'pc1', type: 'programming_pc', tag: 'PC1', label: 'محطة هندسة SCADA و PLC', x: 970, y: 150, rotation: 0, props: {} },
      { id: 'disp1', type: 'digital_display', tag: 'DISP1', label: 'شاشة رقمية للسرعة والجهد', x: 740, y: 340, rotation: 0, props: { displayUnit: 'RPM' } },
      { id: 'clk1', type: 'time_clock', tag: 'CLK1', label: 'ساعة توقيت مبرمجة RTC', x: 120, y: 240, rotation: 0, props: { clockStartHour: 8, clockStopHour: 17, clockSpeedMultiplier: 60 } },
      { id: 'meter1', type: 'hour_meter', tag: 'HM1', label: 'عداد ساعات تشغيل تراكمي', x: 740, y: 490, rotation: 0, props: {} },
      { id: 'sb_start', type: 'pushbutton_no', tag: 'SB1', label: 'زر تشغيل اللوحة', x: 120, y: 380, rotation: 0, props: {} },
      { id: 'sb_stop', type: 'pushbutton_no', tag: 'SB2', label: 'زر إيقاف اللوحة', x: 120, y: 500, rotation: 0, props: {} },
      { id: 'km_m', type: 'contactor_coil', tag: 'KM1', label: 'كنتاكتور المحرك الرئيسي', x: 440, y: 460, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl_run', type: 'pilot_lamp', tag: 'HL1', label: 'لمبة دوران المحرك', x: 570, y: 460, rotation: 0, props: { lampColor: 'green' } },
      { id: 'yv_sort', type: 'solenoid_valve', tag: 'YV1', label: 'صمام فرز المنتجات', x: 440, y: 600, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl_sort', type: 'pilot_lamp', tag: 'HL2', label: 'بيان تشغيل الفرز', x: 570, y: 600, rotation: 0, props: { lampColor: 'amber' } },
    ],
    wires: [
      // 24V DC Power Rails to PLC
      { id: 'w1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc1', toTerminalId: 'L+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc1', toTerminalId: 'M', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc1', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 120, y: 150 }, { x: 340, y: 150 }, { x: 340, y: 320 }, { x: 380, y: 320 }] },

      // Pushbutton inputs to PLC DI
      { id: 'w4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_start', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 80, y: 130 }, { x: 80, y: 340 }, { x: 120, y: 340 }] },
      { id: 'w5', fromComponentId: 'sb_start', fromTerminalId: '4', toComponentId: 'plc1', toTerminalId: 'I0.0', wireType: 'control', waypoints: [{ x: 120, y: 420 }, { x: 280, y: 420 }, { x: 280, y: 140 }, { x: 410, y: 140 }] },
      { id: 'w6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_stop', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 80, y: 130 }, { x: 80, y: 460 }, { x: 120, y: 460 }] },
      { id: 'w7', fromComponentId: 'sb_stop', fromTerminalId: '4', toComponentId: 'plc1', toTerminalId: 'I0.1', wireType: 'control', waypoints: [{ x: 120, y: 540 }, { x: 300, y: 540 }, { x: 300, y: 150 }, { x: 430, y: 150 }] },

      // Time Clock power and schedule output to PLC DI I0.3
      { id: 'w8', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'clk1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 100, y: 130 }, { x: 100, y: 200 }] },
      { id: 'w9', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'clk1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 140, y: 130 }, { x: 140, y: 200 }] },
      { id: 'w10', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'clk1', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 100, y: 130 }, { x: 100, y: 280 }] },
      { id: 'w11', fromComponentId: 'clk1', fromTerminalId: 'NO', toComponentId: 'plc1', toTerminalId: 'I0.3', wireType: 'control', waypoints: [{ x: 160, y: 280 }, { x: 320, y: 280 }, { x: 320, y: 170 }, { x: 470, y: 170 }] },

      // Digital Output Q0.0 (Main Motor KM1 & Pilot Lamp & Hour Meter & Digital Display)
      { id: 'w12', fromComponentId: 'plc1', fromTerminalId: 'Q0.0', toComponentId: 'km_m', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w13', fromComponentId: 'km_m', fromTerminalId: 'A1', toComponentId: 'hl_run', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w14', fromComponentId: 'km_m', fromTerminalId: 'A1', toComponentId: 'meter1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 440, y: 460 }, { x: 670, y: 460 }, { x: 670, y: 550 }] },
      { id: 'w15', fromComponentId: 'km_m', fromTerminalId: 'A1', toComponentId: 'disp1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 440, y: 460 }, { x: 670, y: 460 }, { x: 670, y: 390 }] },

      // Digital Output Q0.1 (Sorting Valve YV1 & Pilot Lamp HL2)
      { id: 'w16', fromComponentId: 'plc1', fromTerminalId: 'Q0.1', toComponentId: 'yv_sort', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 440, y: 320 }, { x: 400, y: 320 }, { x: 400, y: 600 }] },
      { id: 'w17', fromComponentId: 'yv_sort', fromTerminalId: 'A1', toComponentId: 'hl_sort', toTerminalId: 'X1', wireType: 'control' },

      // DC 0V Neutral Return
      { id: 'w18', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km_m', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 130 }, { x: 220, y: 500 }, { x: 440, y: 500 }] },
      { id: 'w19', fromComponentId: 'km_m', fromTerminalId: 'A2', toComponentId: 'hl_run', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w20', fromComponentId: 'km_m', fromTerminalId: 'A2', toComponentId: 'meter1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 500 }, { x: 670, y: 500 }, { x: 670, y: 560 }] },
      { id: 'w21', fromComponentId: 'km_m', fromTerminalId: 'A2', toComponentId: 'disp1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 440, y: 500 }, { x: 670, y: 500 }, { x: 670, y: 400 }] },
      { id: 'w22', fromComponentId: 'km_m', fromTerminalId: 'A2', toComponentId: 'yv_sort', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 500 }, { x: 440, y: 640 }] },
      { id: 'w23', fromComponentId: 'yv_sort', fromTerminalId: 'A2', toComponentId: 'hl_sort', toTerminalId: 'X2', wireType: 'N' },

      // Ethernet & HMI / SCADA Workstation Bus
      { id: 'w24', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'hmi1', toTerminalId: '24V+', wireType: 'control', waypoints: [{ x: 120, y: 40 }, { x: 695, y: 40 }] },
      { id: 'w25', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hmi1', toTerminalId: '0V', wireType: 'N', waypoints: [{ x: 140, y: 30 }, { x: 740, y: 30 }] },
      { id: 'w26', fromComponentId: 'hmi1', fromTerminalId: 'ETH', toComponentId: 'pc1', toTerminalId: 'ETH', wireType: 'control', waypoints: [{ x: 785, y: 230 }, { x: 970, y: 230 }] },
    ],
  },

  // === 14. EATON easyE4 PLC + HMI TOUCH SCREEN LADDER STATION ===
  {
    id: 'eaton_plc_hmi_station',
    titleAr: 'PLC إيتون easyE4 وشاشة لمس HMI (برمجة لادار)',
    subtitleAr: 'وحدة تحكم Eaton easyE4 + شاشة لمسية HMI 7" + أزرار وحساس + أحمال ومؤقت لادار',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'منظومة تحكم صناعية متكاملة تعتمد على جهاز PLC إيتون (Eaton easyE4) بمداخل I1..I6 ومخارج Q1..Q4 مع شاشة لمس صناعية HMI للتحكم والمراقبة (M0 تشغيل، M1 إيقاف، M2 نبضة)، مبرمجة بالكامل بلغة السلم الكهربائي Ladder (لادار).',
    components: [
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'مصدر 24V DC', x: 120, y: 90, rotation: 0, props: {} },
      {
        id: 'eaton1',
        type: 'plc_eaton',
        tag: 'EATON1',
        label: 'PLC إيتون easyE4',
        x: 450,
        y: 220,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'eaton_easy',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'eaton_easy',
            rungs: [
              {
                id: 'er1',
                comment: 'تشغيل الكونتاكتور Q1 من زر اللوحة I1 أو شاشة HMI M0 مع حماية الطوارئ I2',
                contacts: [
                  { id: 'ec1', kind: 'NO', operand: 'I1' },
                  { id: 'ec2', kind: 'NO', operand: 'I2' },
                  { id: 'ec3', kind: 'NC', operand: 'M1' },
                ],
                orBranch: [
                  { id: 'ec4', kind: 'NO', operand: 'M0' },
                  { id: 'ec5', kind: 'NO', operand: 'I2' },
                  { id: 'ec6', kind: 'NC', operand: 'M1' },
                ],
                coil: { kind: 'SET', operand: 'Q1' },
              },
              {
                id: 'er2',
                comment: 'إيقاف القفل الذاتي لـ Q1 عند فصل الطوارئ I2 أو ضغط M1 على شاشة HMI',
                contacts: [{ id: 'ec7', kind: 'NC', operand: 'I2' }],
                orBranch: [{ id: 'ec8', kind: 'NO', operand: 'M1' }],
                coil: { kind: 'RESET', operand: 'Q1' },
              },
              {
                id: 'er3',
                comment: 'تايمر تأخير 2 ثانية T0 عند تشغيل الخط Q1 مع إشارة الحساس I3',
                contacts: [
                  { id: 'ec9', kind: 'NO', operand: 'Q1' },
                  { id: 'ec10', kind: 'NO', operand: 'I3' },
                ],
                coil: { kind: 'TON', operand: 'T0', preset: 2 },
              },
              {
                id: 'er4',
                comment: 'تفعيل الصمام ولمبة البيان Q2 عند انتهاء مؤقت T0',
                contacts: [{ id: 'ec11', kind: 'TIMER_Q', operand: 'T0' }],
                coil: { kind: 'COIL', operand: 'Q2' },
              },
              {
                id: 'er5',
                comment: 'مخرج Q3 يعمل كـ Jog من زر M2 في شاشة HMI أثناء تشغيل الخط',
                contacts: [
                  { id: 'ec12', kind: 'NO', operand: 'Q1' },
                  { id: 'ec13', kind: 'NO', operand: 'M2' },
                ],
                coil: { kind: 'COIL', operand: 'Q3' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'OR', in1: 'I1', in2: 'M0', label: 'Start / HMI' },
              { id: 'B2', type: 'NOT', in1: 'M1', label: 'Not HMI Stop' },
              { id: 'B3', type: 'AND', in1: 'I2', in2: 'B2', label: 'Safety OK' },
              { id: 'B4', type: 'SR', in1: 'B1', in2: 'M1', outputTag: 'Q1', label: 'Eaton Latch Q1' },
              { id: 'B5', type: 'AND', in1: 'Q1', in2: 'I3', label: 'Sensor Gate' },
              { id: 'B6', type: 'TON', in1: 'B5', preset: 2, outputTag: 'Q2', label: 'Delay 2s Q2' },
            ],
            stCode: `// برنامج Eaton easyE4 باللغة الهيكلية ST\nIF (I1 OR M0) AND I2 AND NOT M1 THEN\n  Q1 := TRUE;\nELSIF NOT I2 OR M1 THEN\n  Q1 := FALSE;\nEND_IF;\n\nTON(T0, IN := (Q1 AND I3), PT := 2.0);\nQ2 := T0.Q;\nQ3 := Q1 AND M2;`,
          },
        },
      },
      { id: 'hmi1', type: 'hmi_touch', tag: 'HMI1', label: 'شاشة لمس HMI 7"', x: 770, y: 160, rotation: 0, props: {} },
      { id: 'disp1', type: 'digital_display', tag: 'DSP1', label: 'شاشة قياس الجهد', x: 770, y: 340, rotation: 0, props: { displayUnit: 'V' } },
      { id: 'sb_start', type: 'pushbutton_no', tag: 'SB1', label: 'تشغيل I1', x: 120, y: 250, rotation: 0, props: {} },
      { id: 'es_stop', type: 'estop_nc', tag: 'ES1', label: 'طوارئ I2', x: 120, y: 380, rotation: 0, props: {} },
      { id: 'prox1', type: 'proximity_sensor', tag: 'B1', label: 'حساس قطعة I3', x: 120, y: 510, rotation: 0, props: {} },
      { id: 'km1', type: 'contactor_coil', tag: 'KM1', label: 'كونتاكتور Q1', x: 400, y: 460, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl1', type: 'pilot_lamp', tag: 'HL1', label: 'بيان Q1', x: 520, y: 460, rotation: 0, props: { lampColor: 'green' } },
      { id: 'yv1', type: 'solenoid_valve', tag: 'YV1', label: 'صمام Q2', x: 400, y: 600, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl2', type: 'pilot_lamp', tag: 'HL2', label: 'بيان Q2', x: 520, y: 600, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl3', type: 'pilot_lamp', tag: 'HL3', label: 'بيان Jog Q3', x: 650, y: 530, rotation: 0, props: { lampColor: 'red' } },
    ],
    wires: [
      // 24V Power to Eaton PLC & COM (1L)
      { id: 'w1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'eaton1', toTerminalId: 'L+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'eaton1', toTerminalId: 'M', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'eaton1', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 120, y: 150 }, { x: 340, y: 150 }, { x: 340, y: 310 }, { x: 400, y: 310 }] },

      // Field Inputs -> I1, I2, I3
      { id: 'w4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_start', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 75, y: 130 }, { x: 75, y: 210 }, { x: 120, y: 210 }] },
      { id: 'w5', fromComponentId: 'sb_start', fromTerminalId: '4', toComponentId: 'eaton1', toTerminalId: 'I1', wireType: 'control', waypoints: [{ x: 120, y: 290 }, { x: 260, y: 290 }, { x: 260, y: 140 }, { x: 425, y: 140 }] },
      { id: 'w6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'es_stop', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 75, y: 130 }, { x: 75, y: 340 }, { x: 120, y: 340 }] },
      { id: 'w7', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'eaton1', toTerminalId: 'I2', wireType: 'control', waypoints: [{ x: 120, y: 420 }, { x: 280, y: 420 }, { x: 280, y: 150 }, { x: 445, y: 150 }] },
      { id: 'w8', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'prox1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 75, y: 130 }, { x: 75, y: 470 }, { x: 100, y: 470 }] },
      { id: 'w9', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'prox1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 185, y: 130 }, { x: 185, y: 470 }, { x: 140, y: 470 }] },
      { id: 'w10', fromComponentId: 'prox1', fromTerminalId: 'OUT', toComponentId: 'eaton1', toTerminalId: 'I3', wireType: 'control', waypoints: [{ x: 120, y: 560 }, { x: 300, y: 560 }, { x: 300, y: 160 }, { x: 465, y: 160 }] },

      // Eaton Outputs Q1, Q2, Q3
      { id: 'w11', fromComponentId: 'eaton1', fromTerminalId: 'Q1', toComponentId: 'km1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 425, y: 350 }, { x: 400, y: 350 }] },
      { id: 'w12', fromComponentId: 'km1', fromTerminalId: 'A1', toComponentId: 'hl1', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w13', fromComponentId: 'km1', fromTerminalId: 'A1', toComponentId: 'disp1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 400, y: 410 }, { x: 735, y: 410 }] },
      { id: 'w14', fromComponentId: 'eaton1', fromTerminalId: 'Q2', toComponentId: 'yv1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 450, y: 340 }, { x: 360, y: 340 }, { x: 360, y: 545 }, { x: 400, y: 545 }] },
      { id: 'w15', fromComponentId: 'yv1', fromTerminalId: 'A1', toComponentId: 'hl2', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w16', fromComponentId: 'eaton1', fromTerminalId: 'Q3', toComponentId: 'hl3', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 475, y: 330 }, { x: 650, y: 330 }] },

      // 0V Return Bus
      { id: 'w17', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 130 }, { x: 220, y: 515 }, { x: 400, y: 515 }] },
      { id: 'w18', fromComponentId: 'km1', fromTerminalId: 'A2', toComponentId: 'hl1', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w19', fromComponentId: 'km1', fromTerminalId: 'A2', toComponentId: 'disp1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 400, y: 515 }, { x: 760, y: 515 }] },
      { id: 'w20', fromComponentId: 'km1', fromTerminalId: 'A2', toComponentId: 'yv1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 400, y: 515 }, { x: 400, y: 650 }] },
      { id: 'w21', fromComponentId: 'yv1', fromTerminalId: 'A2', toComponentId: 'hl2', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w22', fromComponentId: 'km1', fromTerminalId: 'A2', toComponentId: 'hl3', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 400, y: 515 }, { x: 650, y: 515 }, { x: 650, y: 580 }] },

      // HMI 24V Supply
      { id: 'w23', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'hmi1', toTerminalId: '24V+', wireType: 'control', waypoints: [{ x: 120, y: 45 }, { x: 725, y: 45 }] },
      { id: 'w24', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hmi1', toTerminalId: '0V', wireType: 'N', waypoints: [{ x: 140, y: 35 }, { x: 770, y: 35 }] },
    ],
  },

  // === 15. LOGIC GATES & PLC LADDER LAB (AND / OR / NOT / XOR / LATCH) ===
  {
    id: 'plc_logic_gates_ladder',
    titleAr: 'مختبر الدوائر المنطقية وبوابات PLC بلغة لادار',
    subtitleAr: 'تمثيل البوابات المنطقية AND و OR و XOR و NOT عملياً بلغة Ladder على Eaton easyE4',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'بيئة تعليمية وهندسية لبناء الدوائر المنطقية بلغة لادار (Ladder): بوابة AND على Q1، بوابة OR على Q2، وبوابة XOR الحصرية على Q3 باستخدام مفاتيح الدخل I1 و I2.',
    components: [
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 120, y: 90, rotation: 0, props: {} },
      {
        id: 'eaton_lab',
        type: 'plc_eaton',
        tag: 'PLC_L',
        label: 'PLC المنطق (Eaton easyE4)',
        x: 440,
        y: 230,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'eaton_easy',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'eaton_easy',
            rungs: [
              {
                id: 'lg_and',
                comment: 'بوابة AND: Q1 = I1 AND I2',
                contacts: [
                  { id: 'la1', kind: 'NO', operand: 'I1' },
                  { id: 'la2', kind: 'NO', operand: 'I2' },
                ],
                coil: { kind: 'COIL', operand: 'Q1' },
              },
              {
                id: 'lg_or',
                comment: 'بوابة OR: Q2 = I1 OR I2',
                contacts: [{ id: 'lo1', kind: 'NO', operand: 'I1' }],
                orBranch: [{ id: 'lo2', kind: 'NO', operand: 'I2' }],
                coil: { kind: 'COIL', operand: 'Q2' },
              },
              {
                id: 'lg_xor',
                comment: 'بوابة XOR الحصرية: Q3 = (I1 AND NOT I2) OR (NOT I1 AND I2)',
                contacts: [
                  { id: 'lx1', kind: 'NO', operand: 'I1' },
                  { id: 'lx2', kind: 'NC', operand: 'I2' },
                ],
                orBranch: [
                  { id: 'lx3', kind: 'NC', operand: 'I1' },
                  { id: 'lx4', kind: 'NO', operand: 'I2' },
                ],
                coil: { kind: 'COIL', operand: 'Q3' },
              },
              {
                id: 'lg_not',
                comment: 'بوابة NOT العاكسة: Q4 = NOT I1',
                contacts: [{ id: 'ln1', kind: 'NC', operand: 'I1' }],
                coil: { kind: 'COIL', operand: 'Q4' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'AND', in1: 'I1', in2: 'I2', outputTag: 'Q1', label: 'AND Gate' },
              { id: 'B2', type: 'OR', in1: 'I1', in2: 'I2', outputTag: 'Q2', label: 'OR Gate' },
              { id: 'B3', type: 'XOR', in1: 'I1', in2: 'I2', outputTag: 'Q3', label: 'XOR Gate' },
              { id: 'B4', type: 'NOT', in1: 'I1', outputTag: 'Q4', label: 'NOT Gate' },
            ],
            stCode: `// البوابات المنطقية الأساسية\nQ1 := I1 AND I2; // AND\nQ2 := I1 OR I2;  // OR\nQ3 := I1 XOR I2; // XOR\nQ4 := NOT I1;    // NOT`,
          },
        },
      },
      { id: 'sw_a', type: 'selector_switch', tag: 'IN_A', label: 'مدخل منطقي A (I1)', x: 120, y: 270, rotation: 0, props: { initialPos: 1 } },
      { id: 'sw_b', type: 'selector_switch', tag: 'IN_B', label: 'مدخل منطقي B (I2)', x: 120, y: 420, rotation: 0, props: { initialPos: 0 } },
      { id: 'hl_and', type: 'pilot_lamp', tag: 'AND', label: 'خرج AND (Q1)', x: 350, y: 470, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_or', type: 'pilot_lamp', tag: 'OR', label: 'خرج OR (Q2)', x: 450, y: 470, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl_xor', type: 'pilot_lamp', tag: 'XOR', label: 'خرج XOR (Q3)', x: 550, y: 470, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_not', type: 'pilot_lamp', tag: 'NOT', label: 'خرج NOT (Q4)', x: 650, y: 470, rotation: 0, props: { lampColor: 'red' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'eaton_lab', toTerminalId: 'L+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'eaton_lab', toTerminalId: 'M', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'eaton_lab', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 120, y: 150 }, { x: 330, y: 150 }, { x: 330, y: 310 }, { x: 390, y: 310 }] },
      { id: 'w4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sw_a', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 75, y: 130 }, { x: 75, y: 215 }, { x: 120, y: 215 }] },
      { id: 'w5', fromComponentId: 'sw_a', fromTerminalId: 'P1', toComponentId: 'eaton_lab', toTerminalId: 'I1', wireType: 'control', waypoints: [{ x: 100, y: 340 }, { x: 250, y: 340 }, { x: 250, y: 140 }, { x: 415, y: 140 }] },
      { id: 'w6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sw_b', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 75, y: 130 }, { x: 75, y: 365 }, { x: 120, y: 365 }] },
      { id: 'w7', fromComponentId: 'sw_b', fromTerminalId: 'P1', toComponentId: 'eaton_lab', toTerminalId: 'I2', wireType: 'control', waypoints: [{ x: 100, y: 490 }, { x: 280, y: 490 }, { x: 280, y: 155 }, { x: 435, y: 155 }] },
      { id: 'w8', fromComponentId: 'eaton_lab', fromTerminalId: 'Q1', toComponentId: 'hl_and', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 415, y: 350 }, { x: 350, y: 350 }] },
      { id: 'w9', fromComponentId: 'eaton_lab', fromTerminalId: 'Q2', toComponentId: 'hl_or', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 440, y: 360 }, { x: 450, y: 360 }] },
      { id: 'w10', fromComponentId: 'eaton_lab', fromTerminalId: 'Q3', toComponentId: 'hl_xor', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 465, y: 350 }, { x: 550, y: 350 }] },
      { id: 'w11', fromComponentId: 'eaton_lab', fromTerminalId: 'Q4', toComponentId: 'hl_not', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 490, y: 340 }, { x: 650, y: 340 }] },
      { id: 'w12', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hl_and', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 220, y: 130 }, { x: 220, y: 540 }, { x: 350, y: 540 }] },
      { id: 'w13', fromComponentId: 'hl_and', fromTerminalId: 'X2', toComponentId: 'hl_or', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w14', fromComponentId: 'hl_or', fromTerminalId: 'X2', toComponentId: 'hl_xor', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w15', fromComponentId: 'hl_xor', fromTerminalId: 'X2', toComponentId: 'hl_not', toTerminalId: 'X2', wireType: 'N' },
    ],
  },

  // === 12C. PLC TANK FILLING (CLASSIC CONTROL + LADDER STYLE) ===
  {
    id: 'plc_tank_filling',
    titleAr: 'محطة تعبئة خزان المياه (PLC Tank Filling بلغة لادار)',
    subtitleAr: 'دائرة كلاسيك كنترول + PLC S7-1200 مع عوامتي مستوى ومضخة 3 فاز وكونتاكتور ولمبات بيان',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'محطة أوتوماتيكية متكاملة لتعبئة الخزانات تدمج لوحة القوى الكلاسيكية (مصدر 3 فاز + قاطع + كونتاكتور + مضخة) مع وحدة Siemens S7-1200 مبرمجة بلغة لادار وعوامتي مستوى منخفض ومرتفع.',
    components: [
      { id: 'sup3', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 150, y: 70, rotation: 0, props: {} },
      { id: 'q_main', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي', x: 150, y: 200, rotation: 0, props: { initialOn: true } },
      { id: 'km_poles', type: 'contactor_poles', tag: 'KM1', label: 'أقطاب مضخة KM1', x: 150, y: 340, rotation: 0, props: {} },
      { id: 'm_pump', type: 'motor_3ph', tag: 'M1', label: 'مضخة الخزان 3F', x: 150, y: 490, rotation: 0, props: { ratedPowerKw: 4, loadFactor: 0.85 } },
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'مصدر 24V DC', x: 430, y: 70, rotation: 0, props: {} },
      {
        id: 'plc_tank',
        type: 'plc_cpu',
        tag: 'PLC1',
        label: 'PLC S7-1200 (خزان)',
        x: 620,
        y: 230,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'siemens_s7_1200',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'siemens_s7_1200',
            rungs: [
              {
                id: 'tk_r1',
                comment: 'تشغيل المنظومة التلقائية (قفل ذاتي M3 من زر البدء I0.0 مع الطوارئ I0.1)',
                contacts: [
                  { id: 'tkc1', kind: 'NO', operand: 'I0.0' },
                  { id: 'tkc2', kind: 'NO', operand: 'I0.1' },
                ],
                orBranch: [
                  { id: 'tkc3', kind: 'NO', operand: 'M3' },
                  { id: 'tkc4', kind: 'NO', operand: 'I0.1' },
                ],
                coil: { kind: 'COIL', operand: 'M3' },
              },
              {
                id: 'tk_r2',
                comment: 'تشغيل مضخة الخزان Q0.0 عند الحاجة للماء (I0.2) وعدم الامتلاء (NOT I0.3)',
                contacts: [
                  { id: 'tkc5', kind: 'NO', operand: 'M3' },
                  { id: 'tkc6', kind: 'NO', operand: 'I0.2' },
                  { id: 'tkc7', kind: 'NC', operand: 'I0.3' },
                ],
                coil: { kind: 'COIL', operand: 'Q0.0' },
              },
              {
                id: 'tk_r3',
                comment: 'لمبة اكتمال الخزان (Q0.1) عند وصول العوامة العليا I0.3',
                contacts: [{ id: 'tkc8', kind: 'NO', operand: 'I0.3' }],
                coil: { kind: 'COIL', operand: 'Q0.1' },
              },
              {
                id: 'tk_r4',
                comment: 'إنذار فصل الطوارئ (Q0.2) عند الضغط على زر الطوارئ I0.1',
                contacts: [{ id: 'tkc9', kind: 'NC', operand: 'I0.1' }],
                coil: { kind: 'COIL', operand: 'Q0.2' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'OR', in1: 'I0.0', in2: 'M3', label: 'Start / Latch' },
              { id: 'B2', type: 'AND', in1: 'B1', in2: 'I0.1', outputTag: 'M3', label: 'Auto Run' },
              { id: 'B3', type: 'NOT', in1: 'I0.3', label: 'Not Full' },
              { id: 'B4', type: 'AND', in1: 'M3', in2: 'I0.2', label: 'Low Level' },
              { id: 'B5', type: 'AND', in1: 'B4', in2: 'B3', outputTag: 'Q0.0', label: 'Pump KM1' },
            ],
            stCode: `// برنامج تعبئة خزان المياه - S7-1200\nM3 := (I0.0 OR M3) AND I0.1;\nQ0.0 := M3 AND I0.2 AND NOT I0.3;\nQ0.1 := I0.3;\nQ0.2 := NOT I0.1;`,
          },
        },
      },
      { id: 'sb_start', type: 'pushbutton_no', tag: 'SB1', label: 'بدء التشغيل I0.0', x: 350, y: 230, rotation: 0, props: {} },
      { id: 'es_stop', type: 'estop_nc', tag: 'ES1', label: 'إيقاف طوارئ I0.1', x: 350, y: 360, rotation: 0, props: {} },
      { id: 'sl_low', type: 'float_switch', tag: 'SL1', label: 'عوامة أدنى مستوى I0.2', x: 350, y: 490, rotation: 0, props: { initialOn: true } },
      { id: 'sl_high', type: 'float_switch', tag: 'SL2', label: 'عوامة امتلاء الخزان I0.3', x: 470, y: 490, rotation: 0, props: { initialOn: false } },
      { id: 'km_coil', type: 'contactor_coil', tag: 'KM1', label: 'ملف مضخة Q0.0', x: 560, y: 410, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl_run', type: 'pilot_lamp', tag: 'HL1', label: 'تشغيل المضخة', x: 660, y: 410, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_full', type: 'pilot_lamp', tag: 'HL2', label: 'الخزان ممتلئ Q0.1', x: 760, y: 410, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl_fault', type: 'pilot_lamp', tag: 'HL3', label: 'فصل طوارئ Q0.2', x: 860, y: 410, rotation: 0, props: { lampColor: 'red' } },
    ],
    wires: [
      { id: 'p1', fromComponentId: 'sup3', fromTerminalId: 'L1', toComponentId: 'q_main', toTerminalId: '1', wireType: 'L1' },
      { id: 'p2', fromComponentId: 'sup3', fromTerminalId: 'L2', toComponentId: 'q_main', toTerminalId: '3', wireType: 'L2' },
      { id: 'p3', fromComponentId: 'sup3', fromTerminalId: 'L3', toComponentId: 'q_main', toTerminalId: '5', wireType: 'L3' },
      { id: 'p4', fromComponentId: 'q_main', fromTerminalId: '2', toComponentId: 'km_poles', toTerminalId: '1', wireType: 'L1' },
      { id: 'p5', fromComponentId: 'q_main', fromTerminalId: '4', toComponentId: 'km_poles', toTerminalId: '3', wireType: 'L2' },
      { id: 'p6', fromComponentId: 'q_main', fromTerminalId: '6', toComponentId: 'km_poles', toTerminalId: '5', wireType: 'L3' },
      { id: 'p7', fromComponentId: 'km_poles', fromTerminalId: '2', toComponentId: 'm_pump', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'p8', fromComponentId: 'km_poles', fromTerminalId: '4', toComponentId: 'm_pump', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'p9', fromComponentId: 'km_poles', fromTerminalId: '6', toComponentId: 'm_pump', toTerminalId: 'W1', wireType: 'L3' },
      { id: 'c1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_tank', toTerminalId: 'L+', wireType: 'control' },
      { id: 'c2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc_tank', toTerminalId: 'M', wireType: 'N' },
      { id: 'c3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_tank', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 410, y: 140 }, { x: 520, y: 140 }, { x: 520, y: 310 }, { x: 560, y: 310 }] },
      { id: 'c4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_start', toTerminalId: '3', wireType: 'control' },
      { id: 'c5', fromComponentId: 'sb_start', fromTerminalId: '4', toComponentId: 'plc_tank', toTerminalId: 'I0.0', wireType: 'control' },
      { id: 'c6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'es_stop', toTerminalId: '1', wireType: 'control' },
      { id: 'c7', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'plc_tank', toTerminalId: 'I0.1', wireType: 'control' },
      { id: 'c8', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sl_low', toTerminalId: '1', wireType: 'control' },
      { id: 'c9', fromComponentId: 'sl_low', fromTerminalId: '2', toComponentId: 'plc_tank', toTerminalId: 'I0.2', wireType: 'control' },
      { id: 'c10', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sl_high', toTerminalId: '1', wireType: 'control' },
      { id: 'c11', fromComponentId: 'sl_high', fromTerminalId: '2', toComponentId: 'plc_tank', toTerminalId: 'I0.3', wireType: 'control' },
      { id: 'c12', fromComponentId: 'plc_tank', fromTerminalId: 'Q0.0', toComponentId: 'km_coil', toTerminalId: 'A1', wireType: 'control' },
      { id: 'c13', fromComponentId: 'plc_tank', fromTerminalId: 'Q0.0', toComponentId: 'hl_run', toTerminalId: 'X1', wireType: 'control' },
      { id: 'c14', fromComponentId: 'plc_tank', fromTerminalId: 'Q0.1', toComponentId: 'hl_full', toTerminalId: 'X1', wireType: 'control' },
      { id: 'c15', fromComponentId: 'plc_tank', fromTerminalId: 'Q0.2', toComponentId: 'hl_fault', toTerminalId: 'X1', wireType: 'control' },
      { id: 'c16', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km_coil', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 495, y: 130 }, { x: 495, y: 550 }, { x: 560, y: 550 }] },
      { id: 'c17', fromComponentId: 'km_coil', fromTerminalId: 'A2', toComponentId: 'hl_run', toTerminalId: 'X2', wireType: 'N' },
      { id: 'c18', fromComponentId: 'hl_run', fromTerminalId: 'X2', toComponentId: 'hl_full', toTerminalId: 'X2', wireType: 'N' },
      { id: 'c19', fromComponentId: 'hl_full', fromTerminalId: 'X2', toComponentId: 'hl_fault', toTerminalId: 'X2', wireType: 'N' },
    ],
  },

  // === 12D. COMPLETE INTEGRATED 10-WEIGHT 216-SHACKLE POULTRY GRADING & SORTING LINE ===
  {
    id: 'plc_poultry_216_sorter',
    titleAr: 'نظام وزن وفرز الدواجن المتكامل (10 أوزان · كهرباء + هواء + PLC · 216 معلق)',
    subtitleAr:
      'محرك سير 3 فاز + أوفرلود + ضاغط هواء وخزان ووحدة FRL وساعة ضغط + PLC 12 مخرج + خلية وزن AI0 + 10 صمامات وأسطوانات إسقاط (500 إلى 1400)',
    categoryAr: 'أنظمة PLC الصناعية الجاهزة',
    descriptionAr:
      'منظومة صناعية متكاملة جاهزة للمحاكاة الفورية: (1) دائرة قدرة 380V لمحرك خط السير 216 معلق مع قاطع وكونتاكتور وأوفرلود، (2) محطة هواء مضغوط 220V كاملة بضاغط ومفتاح ضغط 7 بار وخزان ووحدة خدمة FRL وساعة قياس، (3) وحدة تحكم PLC S7-1200 بـ 12 مخرجاً وخلية وزن AI0 وحساس عداد المعالق 216 وشاشة HMI، (4) 10 صمامات سولينويد و10 أسطوانات إسقاط و10 لمبات بيان للأوزان من 500 إلى 1400 بفارق 100 (وزن 600: 550–650).',
    components: [
      // 1. 3-Phase Overhead Conveyor Drive + Overload Protection
      { id: 'sup3', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 3F + N', x: 110, y: 65, rotation: 0, props: {} },
      { id: 'q_main', type: 'mcb_3p', tag: 'Q1', label: 'قاطع خط السير 25A', x: 110, y: 195, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'km_poles', type: 'contactor_poles', tag: 'KM1', label: 'كونتاكتور السير', x: 110, y: 315, rotation: 0, props: {} },
      { id: 'fr_pow', type: 'overload_power', tag: 'FR1', label: 'أوفرلود محرك السير', x: 110, y: 440, rotation: 0, props: { tripCurrent: 12 } },
      { id: 'm_conv', type: 'motor_3ph', tag: 'M1', label: 'محرك سير 216 معلق', x: 110, y: 585, rotation: 0, props: { ratedPowerKw: 3, loadFactor: 0.9 } },

      // 2. 220V Air Compressor + Auto Pressure Switch + Air Receiver + FRL + Pressure Gauge
      { id: 'q_cmp', type: 'mcb_1p', tag: 'Q2', label: 'قاطع ضاغط الهواء 16A', x: 270, y: 195, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'ps_air', type: 'pressure_switch', tag: 'PS1', label: 'أوتوماتيك الضغط 7 بار', x: 270, y: 315, rotation: 0, props: { setPressureBar: 7, switchMode: 'nc_high' } },
      { id: 'air_cmp', type: 'air_compressor', tag: 'CMP1', label: 'ضاغط الهواء الصناعي', x: 270, y: 450, rotation: 0, props: { ratedPowerKw: 2.2, maxPressureBar: 8, standaloneSource: false } },
      { id: 'air_src', type: 'air_tank', tag: 'ATK1', label: 'خزان الهواء المضغوط', x: 460, y: 585, rotation: 0, props: { standaloneSource: false, maxPressureBar: 10, setPressureBar: 6 } },
      { id: 'frl_1', type: 'frl_unit', tag: 'FRL1', label: 'وحدة الخدمة FRL (6 بار)', x: 640, y: 585, rotation: 0, props: { standaloneSource: false, setPressureBar: 6 } },
      { id: 'pg_1', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة ضغط الشبكة', x: 640, y: 710, rotation: 0, props: { maxPressureBar: 12 } },

      // 3. 24V DC Control Circuit, Safety Interlocks & Field Sensors
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'مصدر تغذية 24V DC', x: 420, y: 65, rotation: 0, props: {} },
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q3', label: 'قاطع التحكم 24V (16A)', x: 420, y: 195, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'sa_line', type: 'selector_switch', tag: 'SA1', label: 'مفتاح تشغيل الخط', x: 420, y: 315, rotation: 0, props: { initialPos: 1 } },
      { id: 'es_stop', type: 'estop_nc', tag: 'ES1', label: 'طوارئ الخط I0.1', x: 535, y: 315, rotation: 0, props: {} },
      { id: 'fr_nc', type: 'overload_nc', tag: 'FR1', label: 'حماية أوفرلود 95-96', x: 535, y: 440, rotation: 0, props: {} },
      { id: 'km_coil', type: 'contactor_coil', tag: 'KM1', label: 'ملف السير KM1', x: 420, y: 440, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'prox_shk', type: 'proximity_sensor', tag: 'B1', label: 'حساس عد المعالق I0.2', x: 645, y: 315, rotation: 0, props: {} },

      // 4. PLC S7-1200 + 12DO Expansion (All 10 Weight Grades: 500..1400 + 216 Shackle Counter)
      {
        id: 'plc_sorter',
        type: 'plc_s7_1200_ext',
        tag: 'PLC1',
        label: 'PLC فرز الدواجن (10 أوزان / 216 معلق)',
        x: 920,
        y: 205,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'siemens_s7_1200',
          initialAnalog: 600,
          analogLabel: 'وزن خلية الحمل (Load Cell)',
          analogUnit: 'g',
          analogMin: 400,
          analogMax: 1500,
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'siemens_s7_1200',
            rungs: [
              {
                id: 'r_bin500',
                comment: 'حوض 1 — وزن 500 (النطاق 450 إلى 549) → صمام وأسطوانة YV1 / Q0.0',
                contacts: [
                  { id: 'p5_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p5_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 450 },
                  { id: 'p5_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 549 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.0' },
              },
              {
                id: 'r_bin600',
                comment: 'حوض 2 — وزن 600 (النطاق 550 إلى 650) → صمام وأسطوانة YV2 / Q0.1',
                contacts: [
                  { id: 'p6_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p6_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 550 },
                  { id: 'p6_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 650 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.1' },
              },
              {
                id: 'r_bin700',
                comment: 'حوض 3 — وزن 700 (النطاق 651 إلى 750) → صمام وأسطوانة YV3 / Q0.2',
                contacts: [
                  { id: 'p7_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p7_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 651 },
                  { id: 'p7_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 750 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.2' },
              },
              {
                id: 'r_bin800',
                comment: 'حوض 4 — وزن 800 (النطاق 751 إلى 850) → صمام وأسطوانة YV4 / Q0.3',
                contacts: [
                  { id: 'p8_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p8_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 751 },
                  { id: 'p8_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 850 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.3' },
              },
              {
                id: 'r_bin900',
                comment: 'حوض 5 — وزن 900 (النطاق 851 إلى 950) → صمام وأسطوانة YV5 / Q0.4',
                contacts: [
                  { id: 'p9_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p9_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 851 },
                  { id: 'p9_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 950 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.4' },
              },
              {
                id: 'r_bin1000',
                comment: 'حوض 6 — وزن 1000 (النطاق 951 إلى 1050) → صمام وأسطوانة YV6 / Q0.5',
                contacts: [
                  { id: 'p10_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p10_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 951 },
                  { id: 'p10_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 1050 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.5' },
              },
              {
                id: 'r_bin1100',
                comment: 'حوض 7 — وزن 1100 (النطاق 1051 إلى 1150) → صمام وأسطوانة YV7 / Q0.6',
                contacts: [
                  { id: 'p11_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p11_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 1051 },
                  { id: 'p11_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 1150 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.6' },
              },
              {
                id: 'r_bin1200',
                comment: 'حوض 8 — وزن 1200 (النطاق 1151 إلى 1250) → صمام وأسطوانة YV8 / Q0.7',
                contacts: [
                  { id: 'p12_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p12_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 1151 },
                  { id: 'p12_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 1250 },
                ],
                coil: { kind: 'COIL', operand: 'Q0.7' },
              },
              {
                id: 'r_bin1300',
                comment: 'حوض 9 — وزن 1300 (النطاق 1251 إلى 1350) → صمام وأسطوانة YV9 / Q1.0',
                contacts: [
                  { id: 'p13_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p13_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 1251 },
                  { id: 'p13_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 1350 },
                ],
                coil: { kind: 'COIL', operand: 'Q1.0' },
              },
              {
                id: 'r_bin1400',
                comment: 'حوض 10 — وزن 1400 (النطاق 1351 إلى 1450) → صمام وأسطوانة YV10 / Q1.1',
                contacts: [
                  { id: 'p14_run', kind: 'NO', operand: 'I0.0' },
                  { id: 'p14_gt', kind: 'GT_AI', operand: 'AI0', compareVal: 1351 },
                  { id: 'p14_lt', kind: 'LT_AI', operand: 'AI0', compareVal: 1450 },
                ],
                coil: { kind: 'COIL', operand: 'Q1.1' },
              },
              {
                id: 'r_shackle_cnt',
                comment: 'عداد معالق السير التصاعدي C0 (دورة كاملة = 216 معلق) من الحساس I0.2',
                contacts: [{ id: 'pc_in', kind: 'NO', operand: 'I0.2' }],
                coil: { kind: 'CTU', operand: 'C0', preset: 216 },
              },
              {
                id: 'r_shackle_rst',
                comment: 'تصفير عداد الـ 216 معلق من شاشة HMI (M1)',
                contacts: [{ id: 'pr_m1', kind: 'NO', operand: 'M1' }],
                coil: { kind: 'CTR_RESET', operand: 'C0' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'AND', in1: 'I0.0', in2: 'I0.2', outputTag: 'M0', label: 'Shackle Pulse' },
              { id: 'B2', type: 'CTU', in1: 'M0', in2: 'M1', preset: 216, label: '216 Shackles' },
            ],
            stCode: `// منظومة وزن وفرز الدواجن المتكاملة - 10 أوزان (216 معلق)\nQ0.0 := I0.0 AND (AI0 >= 450)  AND (AI0 <= 549);  // حوض 500\nQ0.1 := I0.0 AND (AI0 >= 550)  AND (AI0 <= 650);  // حوض 600\nQ0.2 := I0.0 AND (AI0 >= 651)  AND (AI0 <= 750);  // حوض 700\nQ0.3 := I0.0 AND (AI0 >= 751)  AND (AI0 <= 850);  // حوض 800\nQ0.4 := I0.0 AND (AI0 >= 851)  AND (AI0 <= 950);  // حوض 900\nQ0.5 := I0.0 AND (AI0 >= 951)  AND (AI0 <= 1050); // حوض 1000\nQ0.6 := I0.0 AND (AI0 >= 1051) AND (AI0 <= 1150); // حوض 1100\nQ0.7 := I0.0 AND (AI0 >= 1151) AND (AI0 <= 1250); // حوض 1200\nQ1.0 := I0.0 AND (AI0 >= 1251) AND (AI0 <= 1350); // حوض 1300\nQ1.1 := I0.0 AND (AI0 >= 1351) AND (AI0 <= 1450); // حوض 1400\n\nCTU(C0, CU := I0.2, R := M1, PV := 216);\nMW0 := C0.CV;`,
          },
        },
      },

      // 5. Load Cell Weight Transducer, Panel Readouts & HMI Touch Screen
      { id: 'load_cell_sens', type: 'load_cell', tag: 'LC1', label: 'حساس خلية الوزن (Load Cell)', x: 1010, y: 110, rotation: 0, props: { initialAnalog: 600, capacityKg: 5 } },
      { id: 'dsp_wt', type: 'digital_display', tag: 'WT1', label: 'ساعة قراءة الوزن الرقمية (WT1)', x: 1185, y: 110, rotation: 0, props: { displayUnit: 'g' } },
      { id: 'dsp_cnt', type: 'digital_display', tag: 'CNT1', label: 'رقم المعلق (1..216)', x: 1185, y: 235, rotation: 0, props: { displayUnit: 'CNT' } },
      { id: 'hmi_poultry', type: 'hmi_touch', tag: 'HMI1', label: 'شاشة مراقبة الفرز HMI', x: 1365, y: 145, rotation: 0, props: {} },

      // 6. 10 Pneumatic Solenoid Valves (5/2 Way YV1..YV10) for Weight Grades 500..1400
      { id: 'yv1', type: 'valve_5_2_sol', tag: 'YV1', label: 'صمام 5/2 حوض 500 (Q0.0)', x: 810, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv2', type: 'valve_5_2_sol', tag: 'YV2', label: 'صمام 5/2 حوض 600 (Q0.1)', x: 980, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv3', type: 'valve_5_2_sol', tag: 'YV3', label: 'صمام 5/2 حوض 700 (Q0.2)', x: 1150, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv4', type: 'valve_5_2_sol', tag: 'YV4', label: 'صمام 5/2 حوض 800 (Q0.3)', x: 1320, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv5', type: 'valve_5_2_sol', tag: 'YV5', label: 'صمام 5/2 حوض 900 (Q0.4)', x: 1490, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv6', type: 'valve_5_2_sol', tag: 'YV6', label: 'صمام 5/2 حوض 1000 (Q0.5)', x: 1660, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv7', type: 'valve_5_2_sol', tag: 'YV7', label: 'صمام 5/2 حوض 1100 (Q0.6)', x: 1830, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv8', type: 'valve_5_2_sol', tag: 'YV8', label: 'صمام 5/2 حوض 1200 (Q0.7)', x: 2000, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv9', type: 'valve_5_2_sol', tag: 'YV9', label: 'صمام 5/2 حوض 1300 (Q1.0)', x: 2170, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv10', type: 'valve_5_2_sol', tag: 'YV10', label: 'صمام 5/2 حوض 1400 (Q1.1)', x: 2340, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },

      // 7. 10 Double-Acting Pneumatic Drop Cylinders (CYL1..CYL10)
      { id: 'cyl1', type: 'cylinder_double', tag: 'CYL1', label: 'أسطوانة مزدوجة حوض 500', x: 810, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl2', type: 'cylinder_double', tag: 'CYL2', label: 'أسطوانة مزدوجة حوض 600', x: 980, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl3', type: 'cylinder_double', tag: 'CYL3', label: 'أسطوانة مزدوجة حوض 700', x: 1150, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl4', type: 'cylinder_double', tag: 'CYL4', label: 'أسطوانة مزدوجة حوض 800', x: 1320, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl5', type: 'cylinder_double', tag: 'CYL5', label: 'أسطوانة مزدوجة حوض 900', x: 1490, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl6', type: 'cylinder_double', tag: 'CYL6', label: 'أسطوانة مزدوجة حوض 1000', x: 1660, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl7', type: 'cylinder_double', tag: 'CYL7', label: 'أسطوانة مزدوجة حوض 1100', x: 1830, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl8', type: 'cylinder_double', tag: 'CYL8', label: 'أسطوانة مزدوجة حوض 1200', x: 2000, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl9', type: 'cylinder_double', tag: 'CYL9', label: 'أسطوانة مزدوجة حوض 1300', x: 2170, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },
      { id: 'cyl10', type: 'cylinder_double', tag: 'CYL10', label: 'أسطوانة مزدوجة حوض 1400', x: 2340, y: 605, rotation: 0, props: { boreMm: 40, strokeMm: 100 } },

      // 8. 10 Bin Pilot Indicator Lamps (HL1..HL10)
      { id: 'hl500', type: 'pilot_lamp', tag: 'HL1', label: 'بيان حوض 500', x: 810, y: 735, rotation: 0, props: { lampColor: 'blue' } },
      { id: 'hl600', type: 'pilot_lamp', tag: 'HL2', label: 'بيان حوض 600', x: 980, y: 735, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl700', type: 'pilot_lamp', tag: 'HL3', label: 'بيان حوض 700', x: 1150, y: 735, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl800', type: 'pilot_lamp', tag: 'HL4', label: 'بيان حوض 800', x: 1320, y: 735, rotation: 0, props: { lampColor: 'red' } },
      { id: 'hl900', type: 'pilot_lamp', tag: 'HL5', label: 'بيان حوض 900', x: 1490, y: 735, rotation: 0, props: { lampColor: 'blue' } },
      { id: 'hl1000', type: 'pilot_lamp', tag: 'HL6', label: 'بيان حوض 1000', x: 1660, y: 735, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl1100', type: 'pilot_lamp', tag: 'HL7', label: 'بيان حوض 1100', x: 1830, y: 735, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl1200', type: 'pilot_lamp', tag: 'HL8', label: 'بيان حوض 1200', x: 2000, y: 735, rotation: 0, props: { lampColor: 'red' } },
      { id: 'hl1300', type: 'pilot_lamp', tag: 'HL9', label: 'بيان حوض 1300', x: 2170, y: 735, rotation: 0, props: { lampColor: 'blue' } },
      { id: 'hl1400', type: 'pilot_lamp', tag: 'HL10', label: 'بيان حوض 1400', x: 2340, y: 735, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      // 3-Phase Power to Conveyor Motor via MCB + Contactor + Overload
      { id: 'p1', fromComponentId: 'sup3', fromTerminalId: 'L1', toComponentId: 'q_main', toTerminalId: '1', wireType: 'L1' },
      { id: 'p2', fromComponentId: 'sup3', fromTerminalId: 'L2', toComponentId: 'q_main', toTerminalId: '3', wireType: 'L2' },
      { id: 'p3', fromComponentId: 'sup3', fromTerminalId: 'L3', toComponentId: 'q_main', toTerminalId: '5', wireType: 'L3' },
      { id: 'p4', fromComponentId: 'q_main', fromTerminalId: '2', toComponentId: 'km_poles', toTerminalId: '1', wireType: 'L1' },
      { id: 'p5', fromComponentId: 'q_main', fromTerminalId: '4', toComponentId: 'km_poles', toTerminalId: '3', wireType: 'L2' },
      { id: 'p6', fromComponentId: 'q_main', fromTerminalId: '6', toComponentId: 'km_poles', toTerminalId: '5', wireType: 'L3' },
      { id: 'p7', fromComponentId: 'km_poles', fromTerminalId: '2', toComponentId: 'fr_pow', toTerminalId: '1', wireType: 'L1' },
      { id: 'p8', fromComponentId: 'km_poles', fromTerminalId: '4', toComponentId: 'fr_pow', toTerminalId: '3', wireType: 'L2' },
      { id: 'p9', fromComponentId: 'km_poles', fromTerminalId: '6', toComponentId: 'fr_pow', toTerminalId: '5', wireType: 'L3' },
      { id: 'p10', fromComponentId: 'fr_pow', fromTerminalId: '2', toComponentId: 'm_conv', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'p11', fromComponentId: 'fr_pow', fromTerminalId: '4', toComponentId: 'm_conv', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'p12', fromComponentId: 'fr_pow', fromTerminalId: '6', toComponentId: 'm_conv', toTerminalId: 'W1', wireType: 'L3' },

      // 220V Compressor Power via Q2 + Auto Pressure Switch PS1 (7 bar)
      { id: 'ac1', fromComponentId: 'sup3', fromTerminalId: 'L1', toComponentId: 'q_cmp', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 30, y: 125 }, { x: 270, y: 125 }] },
      { id: 'ac2', fromComponentId: 'q_cmp', fromTerminalId: '2', toComponentId: 'ps_air', toTerminalId: '1', wireType: 'control' },
      { id: 'ac3', fromComponentId: 'ps_air', fromTerminalId: '2', toComponentId: 'air_cmp', toTerminalId: 'L', wireType: 'control' },
      { id: 'ac4', fromComponentId: 'sup3', fromTerminalId: 'N', toComponentId: 'air_cmp', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 150, y: 115 }, { x: 325, y: 115 }, { x: 325, y: 385 }, { x: 270, y: 385 }] },

      // Complete Pneumatic Station: Compressor -> Air Tank -> PS1 Sense & FRL -> Pressure Gauge -> Manifold YV1..YV10
      { id: 'pn1', fromComponentId: 'air_cmp', fromTerminalId: 'P', toComponentId: 'air_src', toTerminalId: 'IN', wireType: 'pneumatic', waypoints: [{ x: 360, y: 450 }, { x: 360, y: 585 }] },
      { id: 'pn2', fromComponentId: 'air_src', fromTerminalId: 'OUT', toComponentId: 'frl_1', toTerminalId: 'IN', wireType: 'pneumatic' },
      { id: 'pn3', fromComponentId: 'air_src', fromTerminalId: 'OUT', toComponentId: 'ps_air', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 520, y: 530 }, { x: 335, y: 530 }, { x: 335, y: 360 }, { x: 270, y: 360 }] },
      { id: 'pn4', fromComponentId: 'frl_1', fromTerminalId: 'OUT', toComponentId: 'pg_1', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 700, y: 675 }, { x: 640, y: 675 }] },
      { id: 'pn5', fromComponentId: 'frl_1', fromTerminalId: 'OUT', toComponentId: 'yv1', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 715, y: 585 }, { x: 715, y: 520 }, { x: 810, y: 520 }] },
      { id: 'pn6', fromComponentId: 'yv1', fromTerminalId: 'P', toComponentId: 'yv2', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 810, y: 520 }, { x: 980, y: 520 }] },
      { id: 'pn7', fromComponentId: 'yv2', fromTerminalId: 'P', toComponentId: 'yv3', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 980, y: 520 }, { x: 1150, y: 520 }] },
      { id: 'pn8', fromComponentId: 'yv3', fromTerminalId: 'P', toComponentId: 'yv4', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 1150, y: 520 }, { x: 1320, y: 520 }] },
      { id: 'pn9', fromComponentId: 'yv4', fromTerminalId: 'P', toComponentId: 'yv5', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 1320, y: 520 }, { x: 1490, y: 520 }] },
      { id: 'pn10', fromComponentId: 'yv5', fromTerminalId: 'P', toComponentId: 'yv6', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 1490, y: 520 }, { x: 1660, y: 520 }] },
      { id: 'pn11', fromComponentId: 'yv6', fromTerminalId: 'P', toComponentId: 'yv7', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 1660, y: 520 }, { x: 1830, y: 520 }] },
      { id: 'pn12', fromComponentId: 'yv7', fromTerminalId: 'P', toComponentId: 'yv8', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 1830, y: 520 }, { x: 2000, y: 520 }] },
      { id: 'pn13', fromComponentId: 'yv8', fromTerminalId: 'P', toComponentId: 'yv9', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 2000, y: 520 }, { x: 2170, y: 520 }] },
      { id: 'pn14', fromComponentId: 'yv9', fromTerminalId: 'P', toComponentId: 'yv10', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 2170, y: 520 }, { x: 2340, y: 520 }] },

      // Pneumatic Actuator Tubes (YV1..10 -> CYL1..10, Ports A and B for 5/2 valves & double cylinders)
      { id: 'ca1', fromComponentId: 'yv1', fromTerminalId: 'A', toComponentId: 'cyl1', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 810, y: 390 }, { x: 790, y: 390 }, { x: 790, y: 660 }, { x: 770, y: 660 }] },
      { id: 'cb1', fromComponentId: 'yv1', fromTerminalId: 'B', toComponentId: 'cyl1', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 830, y: 390 }, { x: 850, y: 390 }, { x: 850, y: 660 }, { x: 850, y: 660 }] },
      { id: 'ca2', fromComponentId: 'yv2', fromTerminalId: 'A', toComponentId: 'cyl2', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 980, y: 390 }, { x: 960, y: 390 }, { x: 960, y: 660 }, { x: 940, y: 660 }] },
      { id: 'cb2', fromComponentId: 'yv2', fromTerminalId: 'B', toComponentId: 'cyl2', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1000, y: 390 }, { x: 1020, y: 390 }, { x: 1020, y: 660 }, { x: 1020, y: 660 }] },
      { id: 'ca3', fromComponentId: 'yv3', fromTerminalId: 'A', toComponentId: 'cyl3', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 1150, y: 390 }, { x: 1130, y: 390 }, { x: 1130, y: 660 }, { x: 1110, y: 660 }] },
      { id: 'cb3', fromComponentId: 'yv3', fromTerminalId: 'B', toComponentId: 'cyl3', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1170, y: 390 }, { x: 1190, y: 390 }, { x: 1190, y: 660 }, { x: 1190, y: 660 }] },
      { id: 'ca4', fromComponentId: 'yv4', fromTerminalId: 'A', toComponentId: 'cyl4', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 1320, y: 390 }, { x: 1300, y: 390 }, { x: 1300, y: 660 }, { x: 1280, y: 660 }] },
      { id: 'cb4', fromComponentId: 'yv4', fromTerminalId: 'B', toComponentId: 'cyl4', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1340, y: 390 }, { x: 1360, y: 390 }, { x: 1360, y: 660 }, { x: 1360, y: 660 }] },
      { id: 'ca5', fromComponentId: 'yv5', fromTerminalId: 'A', toComponentId: 'cyl5', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 1490, y: 390 }, { x: 1470, y: 390 }, { x: 1470, y: 660 }, { x: 1450, y: 660 }] },
      { id: 'cb5', fromComponentId: 'yv5', fromTerminalId: 'B', toComponentId: 'cyl5', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1510, y: 390 }, { x: 1530, y: 390 }, { x: 1530, y: 660 }, { x: 1530, y: 660 }] },
      { id: 'ca6', fromComponentId: 'yv6', fromTerminalId: 'A', toComponentId: 'cyl6', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 1660, y: 390 }, { x: 1640, y: 390 }, { x: 1640, y: 660 }, { x: 1620, y: 660 }] },
      { id: 'cb6', fromComponentId: 'yv6', fromTerminalId: 'B', toComponentId: 'cyl6', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1680, y: 390 }, { x: 1700, y: 390 }, { x: 1700, y: 660 }, { x: 1700, y: 660 }] },
      { id: 'ca7', fromComponentId: 'yv7', fromTerminalId: 'A', toComponentId: 'cyl7', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 1830, y: 390 }, { x: 1810, y: 390 }, { x: 1810, y: 660 }, { x: 1790, y: 660 }] },
      { id: 'cb7', fromComponentId: 'yv7', fromTerminalId: 'B', toComponentId: 'cyl7', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 1850, y: 390 }, { x: 1870, y: 390 }, { x: 1870, y: 660 }, { x: 1870, y: 660 }] },
      { id: 'ca8', fromComponentId: 'yv8', fromTerminalId: 'A', toComponentId: 'cyl8', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 2000, y: 390 }, { x: 1980, y: 390 }, { x: 1980, y: 660 }, { x: 1960, y: 660 }] },
      { id: 'cb8', fromComponentId: 'yv8', fromTerminalId: 'B', toComponentId: 'cyl8', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 2020, y: 390 }, { x: 2040, y: 390 }, { x: 2040, y: 660 }, { x: 2040, y: 660 }] },
      { id: 'ca9', fromComponentId: 'yv9', fromTerminalId: 'A', toComponentId: 'cyl9', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 2170, y: 390 }, { x: 2150, y: 390 }, { x: 2150, y: 660 }, { x: 2130, y: 660 }] },
      { id: 'cb9', fromComponentId: 'yv9', fromTerminalId: 'B', toComponentId: 'cyl9', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 2190, y: 390 }, { x: 2210, y: 390 }, { x: 2210, y: 660 }, { x: 2210, y: 660 }] },
      { id: 'ca10', fromComponentId: 'yv10', fromTerminalId: 'A', toComponentId: 'cyl10', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 2340, y: 390 }, { x: 2320, y: 390 }, { x: 2320, y: 660 }, { x: 2300, y: 660 }] },
      { id: 'cb10', fromComponentId: 'yv10', fromTerminalId: 'B', toComponentId: 'cyl10', toTerminalId: 'B', wireType: 'pneumatic', waypoints: [{ x: 2360, y: 390 }, { x: 2380, y: 390 }, { x: 2380, y: 660 }, { x: 2380, y: 660 }] },

      // 24V DC Control Supply -> Q3 -> PLC, Displays, HMI
      { id: 'c1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control' },
      { id: 'c2', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'plc_sorter', toTerminalId: 'L+', wireType: 'control', waypoints: [{ x: 420, y: 245 }, { x: 710, y: 245 }, { x: 710, y: 125 }, { x: 770, y: 125 }] },
      { id: 'c3', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc_sorter', toTerminalId: 'M', wireType: 'N', waypoints: [{ x: 440, y: 105 }, { x: 795, y: 105 }] },
      { id: 'c4', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'plc_sorter', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 710, y: 245 }, { x: 710, y: 295 }, { x: 770, y: 295 }] },
      { id: 'c5', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'dsp_wt', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 710, y: 40 }, { x: 1150, y: 40 }] },
      { id: 'c6', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'dsp_wt', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 440, y: 28 }, { x: 1175, y: 28 }] },
      { id: 'c7', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'dsp_cnt', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 1150, y: 185 }, { x: 1150, y: 290 }] },
      { id: 'c8', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'dsp_cnt', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 1175, y: 175 }, { x: 1175, y: 290 }] },
      { id: 'c9', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'hmi_poultry', toTerminalId: '24V+', wireType: 'control', waypoints: [{ x: 1150, y: 40 }, { x: 1320, y: 40 }] },
      { id: 'c10', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hmi_poultry', toTerminalId: '0V', wireType: 'N', waypoints: [{ x: 1175, y: 28 }, { x: 1365, y: 28 }] },

      // Load Cell Sensor LC1 Wiring to Power and Display WT1
      { id: 'lc1', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'load_cell_sens', toTerminalId: 'EXC+', wireType: 'control', waypoints: [{ x: 710, y: 40 }, { x: 977, y: 40 }] },
      { id: 'lc2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'load_cell_sens', toTerminalId: 'EXC-', wireType: 'N', waypoints: [{ x: 440, y: 28 }, { x: 999, y: 28 }] },
      { id: 'lc3', fromComponentId: 'load_cell_sens', fromTerminalId: 'SIG+', toComponentId: 'dsp_wt', toTerminalId: 'IN+', wireType: 'control', waypoints: [{ x: 1021, y: 145 }, { x: 1140, y: 145 }, { x: 1200, y: 145 }] },
      { id: 'lc4', fromComponentId: 'load_cell_sens', fromTerminalId: 'SIG-', toComponentId: 'dsp_wt', toTerminalId: 'IN-', wireType: 'control', waypoints: [{ x: 1043, y: 145 }, { x: 1155, y: 145 }, { x: 1225, y: 145 }] },

      // Conveyor Start + E-Stop + Overload NC (95-96) -> KM1 Coil & PLC I0.0 / I0.1
      { id: 'c11', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'sa_line', toTerminalId: 'COM', wireType: 'control' },
      { id: 'c12', fromComponentId: 'sa_line', fromTerminalId: 'P1', toComponentId: 'es_stop', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 400, y: 370 }, { x: 470, y: 370 }, { x: 470, y: 260 }, { x: 535, y: 260 }] },
      { id: 'c13', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'fr_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'c14', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'plc_sorter', toTerminalId: 'I0.1', wireType: 'control', waypoints: [{ x: 535, y: 375 }, { x: 585, y: 375 }, { x: 585, y: 95 }, { x: 860, y: 95 }] },
      { id: 'c15', fromComponentId: 'fr_nc', fromTerminalId: '96', toComponentId: 'km_coil', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 535, y: 495 }, { x: 480, y: 495 }, { x: 480, y: 390 }, { x: 420, y: 390 }] },
      { id: 'c16', fromComponentId: 'fr_nc', fromTerminalId: '96', toComponentId: 'plc_sorter', toTerminalId: 'I0.0', wireType: 'control', waypoints: [{ x: 535, y: 495 }, { x: 595, y: 495 }, { x: 595, y: 80 }, { x: 830, y: 80 }] },
      { id: 'c17', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km_coil', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 505 }, { x: 420, y: 505 }] },

      // Shackle Counter Proximity Sensor (B1 -> I0.2)
      { id: 'c18', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'prox_shk', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 420, y: 245 }, { x: 625, y: 245 }] },
      { id: 'c19', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'prox_shk', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 440, y: 105 }, { x: 665, y: 105 }] },
      { id: 'c20', fromComponentId: 'prox_shk', fromTerminalId: 'OUT', toComponentId: 'plc_sorter', toTerminalId: 'I0.2', wireType: 'control', waypoints: [{ x: 645, y: 375 }, { x: 690, y: 375 }, { x: 690, y: 115 }, { x: 890, y: 115 }] },

      // PLC Outputs Q0.0..Q1.1 -> 10 Solenoid Valves YV1..YV10
      { id: 'o1', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.0', toComponentId: 'yv1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 800, y: 300 }, { x: 770, y: 300 }] },
      { id: 'o2', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.1', toComponentId: 'yv2', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 825, y: 310 }, { x: 940, y: 310 }] },
      { id: 'o3', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.2', toComponentId: 'yv3', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 850, y: 320 }, { x: 1110, y: 320 }] },
      { id: 'o4', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.3', toComponentId: 'yv4', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 875, y: 330 }, { x: 1280, y: 330 }] },
      { id: 'o5', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.4', toComponentId: 'yv5', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 900, y: 340 }, { x: 1450, y: 340 }] },
      { id: 'o6', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.5', toComponentId: 'yv6', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 925, y: 350 }, { x: 1620, y: 350 }] },
      { id: 'o7', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.6', toComponentId: 'yv7', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 950, y: 360 }, { x: 1790, y: 360 }] },
      { id: 'o8', fromComponentId: 'plc_sorter', fromTerminalId: 'Q0.7', toComponentId: 'yv8', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 975, y: 370 }, { x: 1960, y: 370 }] },
      { id: 'o9', fromComponentId: 'plc_sorter', fromTerminalId: 'Q1.0', toComponentId: 'yv9', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1005, y: 380 }, { x: 2130, y: 380 }] },
      { id: 'o10', fromComponentId: 'plc_sorter', fromTerminalId: 'Q1.1', toComponentId: 'yv10', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1030, y: 388 }, { x: 2300, y: 388 }] },

      // Parallel Bin Lamps HL1..HL10
      { id: 'l1', fromComponentId: 'yv1', fromTerminalId: 'A1', toComponentId: 'hl500', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 755, y: 410 }, { x: 755, y: 685 }, { x: 810, y: 685 }] },
      { id: 'l2', fromComponentId: 'yv2', fromTerminalId: 'A1', toComponentId: 'hl600', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 925, y: 410 }, { x: 925, y: 685 }, { x: 980, y: 685 }] },
      { id: 'l3', fromComponentId: 'yv3', fromTerminalId: 'A1', toComponentId: 'hl700', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1095, y: 410 }, { x: 1095, y: 685 }, { x: 1150, y: 685 }] },
      { id: 'l4', fromComponentId: 'yv4', fromTerminalId: 'A1', toComponentId: 'hl800', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1265, y: 410 }, { x: 1265, y: 685 }, { x: 1320, y: 685 }] },
      { id: 'l5', fromComponentId: 'yv5', fromTerminalId: 'A1', toComponentId: 'hl900', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1435, y: 410 }, { x: 1435, y: 685 }, { x: 1490, y: 685 }] },
      { id: 'l6', fromComponentId: 'yv6', fromTerminalId: 'A1', toComponentId: 'hl1000', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1605, y: 410 }, { x: 1605, y: 685 }, { x: 1660, y: 685 }] },
      { id: 'l7', fromComponentId: 'yv7', fromTerminalId: 'A1', toComponentId: 'hl1100', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1775, y: 410 }, { x: 1775, y: 685 }, { x: 1830, y: 685 }] },
      { id: 'l8', fromComponentId: 'yv8', fromTerminalId: 'A1', toComponentId: 'hl1200', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1945, y: 410 }, { x: 1945, y: 685 }, { x: 2000, y: 685 }] },
      { id: 'l9', fromComponentId: 'yv9', fromTerminalId: 'A1', toComponentId: 'hl1300', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 2115, y: 410 }, { x: 2115, y: 685 }, { x: 2170, y: 685 }] },
      { id: 'l10', fromComponentId: 'yv10', fromTerminalId: 'A1', toComponentId: 'hl1400', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 2285, y: 410 }, { x: 2285, y: 685 }, { x: 2340, y: 685 }] },

      // Common 0V Return Bus for YV1..YV10 & HL1..HL10
      { id: 'n1', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'yv1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 505 }, { x: 770, y: 505 }] },
      { id: 'n2', fromComponentId: 'yv1', fromTerminalId: 'A2', toComponentId: 'yv2', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 770, y: 505 }, { x: 940, y: 505 }] },
      { id: 'n3', fromComponentId: 'yv2', fromTerminalId: 'A2', toComponentId: 'yv3', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 940, y: 505 }, { x: 1110, y: 505 }] },
      { id: 'n4', fromComponentId: 'yv3', fromTerminalId: 'A2', toComponentId: 'yv4', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1110, y: 505 }, { x: 1280, y: 505 }] },
      { id: 'n5', fromComponentId: 'yv4', fromTerminalId: 'A2', toComponentId: 'yv5', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1280, y: 505 }, { x: 1450, y: 505 }] },
      { id: 'n6', fromComponentId: 'yv5', fromTerminalId: 'A2', toComponentId: 'yv6', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1450, y: 505 }, { x: 1620, y: 505 }] },
      { id: 'n7', fromComponentId: 'yv6', fromTerminalId: 'A2', toComponentId: 'yv7', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1620, y: 505 }, { x: 1790, y: 505 }] },
      { id: 'n8', fromComponentId: 'yv7', fromTerminalId: 'A2', toComponentId: 'yv8', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1790, y: 505 }, { x: 1960, y: 505 }] },
      { id: 'n9', fromComponentId: 'yv8', fromTerminalId: 'A2', toComponentId: 'yv9', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1960, y: 505 }, { x: 2130, y: 505 }] },
      { id: 'n10', fromComponentId: 'yv9', fromTerminalId: 'A2', toComponentId: 'yv10', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 2130, y: 505 }, { x: 2300, y: 505 }] },

      { id: 'nl1', fromComponentId: 'yv1', fromTerminalId: 'A2', toComponentId: 'hl500', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 740, y: 505 }, { x: 740, y: 790 }, { x: 810, y: 790 }] },
      { id: 'nl2', fromComponentId: 'hl500', fromTerminalId: 'X2', toComponentId: 'hl600', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 810, y: 790 }, { x: 980, y: 790 }] },
      { id: 'nl3', fromComponentId: 'hl600', fromTerminalId: 'X2', toComponentId: 'hl700', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 980, y: 790 }, { x: 1150, y: 790 }] },
      { id: 'nl4', fromComponentId: 'hl700', fromTerminalId: 'X2', toComponentId: 'hl800', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1150, y: 790 }, { x: 1320, y: 790 }] },
      { id: 'nl5', fromComponentId: 'hl800', fromTerminalId: 'X2', toComponentId: 'hl900', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1320, y: 790 }, { x: 1490, y: 790 }] },
      { id: 'nl6', fromComponentId: 'hl900', fromTerminalId: 'X2', toComponentId: 'hl1000', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1490, y: 790 }, { x: 1660, y: 790 }] },
      { id: 'nl7', fromComponentId: 'hl1000', fromTerminalId: 'X2', toComponentId: 'hl1100', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1660, y: 790 }, { x: 1830, y: 790 }] },
      { id: 'nl8', fromComponentId: 'hl1100', fromTerminalId: 'X2', toComponentId: 'hl1200', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1830, y: 790 }, { x: 2000, y: 790 }] },
      { id: 'nl9', fromComponentId: 'hl1200', fromTerminalId: 'X2', toComponentId: 'hl1300', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 2000, y: 790 }, { x: 2170, y: 790 }] },
      { id: 'nl10', fromComponentId: 'hl1300', fromTerminalId: 'X2', toComponentId: 'hl1400', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 2170, y: 790 }, { x: 2340, y: 790 }] },
    ],
  },

  // === 12E. PLC BOTTLE FILLING & BATCH-12 PACKAGING LINE ===
  {
    id: 'plc_bottle_packaging_line',
    titleAr: 'خط تعبئة وتغليف العبوات الآلي PLC (دفعة 12 عبوة)',
    subtitleAr: 'سير تعبئة 3 فاز + حساس وصول العبوة + صمام تعبئة بتايمر 2 ثانية + عداد 12 عبوة وأسطوانة ترحيل',
    categoryAr: 'أنظمة PLC الصناعية الجاهزة',
    descriptionAr:
      'نظام تعبئة آلي جاهز بلغة لادار: يعمل سير العبوات عند التشغيل، وعند وصول العبوة أمام الحساس I0.2 يتوقف السير ويفتح صمام التعبئة Q0.1 لمدة ثانيتين (TON T0)، ثم يعد العبوة في العداد C0 (12 عبوة للكرتونة) ويفعّل بوابة دفع الكرتون عند الاكتمال.',
    components: [
      { id: 'sup3', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 130, y: 65, rotation: 0, props: {} },
      { id: 'q_main', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي', x: 130, y: 195, rotation: 0, props: { initialOn: true } },
      { id: 'km_poles', type: 'contactor_poles', tag: 'KM1', label: 'أقطاب السير', x: 130, y: 330, rotation: 0, props: {} },
      { id: 'm_conv', type: 'motor_3ph', tag: 'M1', label: 'محرك سير التعبئة', x: 130, y: 475, rotation: 0, props: { ratedPowerKw: 2.2, loadFactor: 0.85 } },
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'مصدر 24V DC', x: 370, y: 65, rotation: 0, props: {} },
      { id: 'sb_start', type: 'pushbutton_no', tag: 'SB1', label: 'بدء الخط I0.0', x: 310, y: 205, rotation: 0, props: {} },
      { id: 'es_stop', type: 'estop_nc', tag: 'ES1', label: 'طوارئ I0.1', x: 310, y: 335, rotation: 0, props: {} },
      { id: 'prox_btl', type: 'proximity_sensor', tag: 'B1', label: 'حساس العبوة I0.2', x: 310, y: 475, rotation: 0, props: {} },
      {
        id: 'plc_pack',
        type: 'plc_cpu',
        tag: 'PLC1',
        label: 'PLC خط التعبئة',
        x: 560,
        y: 215,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'siemens_s7_1200',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'siemens_s7_1200',
            rungs: [
              {
                id: 'bp_r1',
                comment: 'تشغيل المنظومة M2 (قفل ذاتي من I0.0 أو M0 مع الطوارئ I0.1)',
                contacts: [
                  { id: 'bp1', kind: 'NO', operand: 'I0.0' },
                  { id: 'bp2', kind: 'NO', operand: 'I0.1' },
                ],
                orBranch: [
                  { id: 'bp3', kind: 'NO', operand: 'M2' },
                  { id: 'bp4', kind: 'NO', operand: 'I0.1' },
                ],
                coil: { kind: 'COIL', operand: 'M2' },
              },
              {
                id: 'bp_r2',
                comment: 'تشغيل سير النقل Q0.0 عند غياب العبوة تحت الصمام (NOT I0.2)',
                contacts: [
                  { id: 'bp5', kind: 'NO', operand: 'M2' },
                  { id: 'bp6', kind: 'NC', operand: 'I0.2' },
                ],
                coil: { kind: 'COIL', operand: 'Q0.0' },
              },
              {
                id: 'bp_r3',
                comment: 'فتح صمام التعبئة Q0.1 عند وجود العبوة I0.2 قبل انتهاء التايمر T0',
                contacts: [
                  { id: 'bp7', kind: 'NO', operand: 'M2' },
                  { id: 'bp8', kind: 'NO', operand: 'I0.2' },
                  { id: 'bp9', kind: 'NC', operand: 'T0.Q' },
                ],
                coil: { kind: 'COIL', operand: 'Q0.1' },
              },
              {
                id: 'bp_r4',
                comment: 'مؤقت زمن التعبئة TON T0 = ثانيتان',
                contacts: [
                  { id: 'bp10', kind: 'NO', operand: 'M2' },
                  { id: 'bp11', kind: 'NO', operand: 'I0.2' },
                ],
                coil: { kind: 'TON', operand: 'T0', preset: 2 },
              },
              {
                id: 'bp_r5',
                comment: 'عداد العبوات التصاعدي C0 (هدف 12 عبوة لكل صندوق)',
                contacts: [{ id: 'bp12', kind: 'TIMER_Q', operand: 'T0' }],
                coil: { kind: 'CTU', operand: 'C0', preset: 12 },
              },
              {
                id: 'bp_r6',
                comment: 'أسطوانة ترحيل الصندوق Q0.2 عند اكتمال 12 عبوة (C0.Q)',
                contacts: [{ id: 'bp13', kind: 'CTR_Q', operand: 'C0' }],
                coil: { kind: 'COIL', operand: 'Q0.2' },
              },
              {
                id: 'bp_r7',
                comment: 'تصفير العداد من زر HMI M1',
                contacts: [{ id: 'bp14', kind: 'NO', operand: 'M1' }],
                coil: { kind: 'CTR_RESET', operand: 'C0' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'SR', in1: 'I0.0', in2: 'M1', outputTag: 'M2', label: 'Line Latch' },
              { id: 'B2', type: 'TON', in1: 'I0.2', preset: 2, outputTag: 'Q0.1', label: 'Fill 2s' },
              { id: 'B3', type: 'CTU', in1: 'B2', in2: 'M1', preset: 12, outputTag: 'Q0.2', label: 'Batch 12' },
            ],
            stCode: `// خط تعبئة وتغليف العبوات - 12 عبوة\nM2 := (I0.0 OR M0 OR M2) AND I0.1;\nQ0.0 := M2 AND NOT I0.2;\nTON(T0, IN := M2 AND I0.2, PT := 2.0);\nQ0.1 := M2 AND I0.2 AND NOT T0.Q;\nCTU(C0, CU := T0.Q, R := M1, PV := 12);\nQ0.2 := C0.Q;`,
          },
        },
      },
      { id: 'dsp_cnt', type: 'digital_display', tag: 'CNT1', label: 'عداد العبوات (12)', x: 780, y: 185, rotation: 0, props: { displayUnit: 'CNT' } },
      { id: 'km_coil', type: 'contactor_coil', tag: 'KM1', label: 'ملف السير Q0.0', x: 500, y: 450, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'air_src', type: 'air_tank', tag: 'ATK1', label: 'مصدر هواء 6 بار', x: 500, y: 585, rotation: 0, props: { standaloneSource: true, setPressureBar: 6 } },
      { id: 'yv_fill', type: 'valve_3_2_sol', tag: 'YV1', label: 'صمام التعبئة Q0.1', x: 660, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'yv_box', type: 'valve_3_2_sol', tag: 'YV2', label: 'صمام ترحيل الصندوق Q0.2', x: 840, y: 450, rotation: 0, props: { coilVoltage: '24V DC', medium: 'air' } },
      { id: 'cyl_box', type: 'cylinder_single', tag: 'CYL1', label: 'ذراع ترحيل الصندوق', x: 840, y: 600, rotation: 0, props: { boreMm: 40, strokeMm: 120 } },
      { id: 'hl_fill', type: 'pilot_lamp', tag: 'HL1', label: 'جاري التعبئة', x: 660, y: 600, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_full', type: 'pilot_lamp', tag: 'HL2', label: 'اكتمال 12 عبوة', x: 990, y: 450, rotation: 0, props: { lampColor: 'amber' } },
    ],
    wires: [
      { id: 'p1', fromComponentId: 'sup3', fromTerminalId: 'L1', toComponentId: 'q_main', toTerminalId: '1', wireType: 'L1' },
      { id: 'p2', fromComponentId: 'sup3', fromTerminalId: 'L2', toComponentId: 'q_main', toTerminalId: '3', wireType: 'L2' },
      { id: 'p3', fromComponentId: 'sup3', fromTerminalId: 'L3', toComponentId: 'q_main', toTerminalId: '5', wireType: 'L3' },
      { id: 'p4', fromComponentId: 'q_main', fromTerminalId: '2', toComponentId: 'km_poles', toTerminalId: '1', wireType: 'L1' },
      { id: 'p5', fromComponentId: 'q_main', fromTerminalId: '4', toComponentId: 'km_poles', toTerminalId: '3', wireType: 'L2' },
      { id: 'p6', fromComponentId: 'q_main', fromTerminalId: '6', toComponentId: 'km_poles', toTerminalId: '5', wireType: 'L3' },
      { id: 'p7', fromComponentId: 'km_poles', fromTerminalId: '2', toComponentId: 'm_conv', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'p8', fromComponentId: 'km_poles', fromTerminalId: '4', toComponentId: 'm_conv', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'p9', fromComponentId: 'km_poles', fromTerminalId: '6', toComponentId: 'm_conv', toTerminalId: 'W1', wireType: 'L3' },
      { id: 'c1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_pack', toTerminalId: 'L+', wireType: 'control' },
      { id: 'c2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc_pack', toTerminalId: 'M', wireType: 'N' },
      { id: 'c3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_pack', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 350, y: 120 }, { x: 460, y: 120 }, { x: 460, y: 295 }, { x: 500, y: 295 }] },
      { id: 'c4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'dsp_cnt', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 350, y: 45 }, { x: 745, y: 45 }] },
      { id: 'c5', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'dsp_cnt', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 390, y: 33 }, { x: 770, y: 33 }] },
      { id: 'c6', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sb_start', toTerminalId: '3', wireType: 'control' },
      { id: 'c7', fromComponentId: 'sb_start', fromTerminalId: '4', toComponentId: 'plc_pack', toTerminalId: 'I0.0', wireType: 'control' },
      { id: 'c8', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'es_stop', toTerminalId: '1', wireType: 'control' },
      { id: 'c9', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'plc_pack', toTerminalId: 'I0.1', wireType: 'control' },
      { id: 'c10', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'prox_btl', toTerminalId: 'L', wireType: 'control' },
      { id: 'c11', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'prox_btl', toTerminalId: 'N', wireType: 'N' },
      { id: 'c12', fromComponentId: 'prox_btl', fromTerminalId: 'OUT', toComponentId: 'plc_pack', toTerminalId: 'I0.2', wireType: 'control' },
      { id: 'o1', fromComponentId: 'plc_pack', fromTerminalId: 'Q0.0', toComponentId: 'km_coil', toTerminalId: 'A1', wireType: 'control' },
      { id: 'o2', fromComponentId: 'plc_pack', fromTerminalId: 'Q0.1', toComponentId: 'yv_fill', toTerminalId: 'A1', wireType: 'control' },
      { id: 'o3', fromComponentId: 'plc_pack', fromTerminalId: 'Q0.1', toComponentId: 'hl_fill', toTerminalId: 'X1', wireType: 'control' },
      { id: 'o4', fromComponentId: 'plc_pack', fromTerminalId: 'Q0.2', toComponentId: 'yv_box', toTerminalId: 'A1', wireType: 'control' },
      { id: 'o5', fromComponentId: 'plc_pack', fromTerminalId: 'Q0.2', toComponentId: 'hl_full', toTerminalId: 'X1', wireType: 'control' },
      { id: 'n1', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'km_coil', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 390, y: 520 }, { x: 500, y: 520 }] },
      { id: 'n2', fromComponentId: 'km_coil', fromTerminalId: 'A2', toComponentId: 'yv_fill', toTerminalId: 'A2', wireType: 'N' },
      { id: 'n3', fromComponentId: 'yv_fill', fromTerminalId: 'A2', toComponentId: 'yv_box', toTerminalId: 'A2', wireType: 'N' },
      { id: 'n4', fromComponentId: 'yv_fill', fromTerminalId: 'A2', toComponentId: 'hl_fill', toTerminalId: 'X2', wireType: 'N' },
      { id: 'n5', fromComponentId: 'yv_box', fromTerminalId: 'A2', toComponentId: 'hl_full', toTerminalId: 'X2', wireType: 'N' },
      { id: 'a1', fromComponentId: 'air_src', fromTerminalId: 'OUT', toComponentId: 'yv_box', toTerminalId: 'P', wireType: 'pneumatic', waypoints: [{ x: 580, y: 585 }, { x: 580, y: 525 }, { x: 840, y: 525 }] },
      { id: 'a2', fromComponentId: 'yv_box', fromTerminalId: 'A', toComponentId: 'cyl_box', toTerminalId: 'A', wireType: 'pneumatic', waypoints: [{ x: 840, y: 390 }, { x: 920, y: 390 }, { x: 920, y: 655 }, { x: 800, y: 655 }] },
    ],
  },

  // === 12F. PLC TRAFFIC JUNCTION SEQUENTIAL TIMER CONTROL (EATON) ===
  {
    id: 'plc_traffic_junction',
    titleAr: 'نظام إشارات مرور ذكي وتتابع زمني PLC (Eaton easyE4)',
    subtitleAr: 'حلقة مؤقتات TON متعاقبة لتشغيل الأحمر والأصفر والأخضر تلقائياً بلغة لادار',
    categoryAr: 'أنظمة PLC الصناعية الجاهزة',
    descriptionAr:
      'دائرة جاهزة لتشغيل تتابع إشارات المرور أو خطوط الإشارة الصناعية باستخدام ثلاثة مؤقتات TON مترابطة على وحدة Eaton easyE4 (أخضر 4 ثوانٍ ← أصفر 2 ثانية ← أحمر 4 ثوانٍ وتكرار تلقائي).',
    components: [
      { id: 'ps24', type: 'supply_dc24', tag: 'G1', label: 'مصدر 24V DC', x: 200, y: 80, rotation: 0, props: {} },
      { id: 'sa_auto', type: 'selector_switch', tag: 'SA1', label: 'تشغيل التتابع I1', x: 200, y: 230, rotation: 0, props: { initialPos: 1 } },
      {
        id: 'plc_trf',
        type: 'plc_eaton',
        tag: 'EATON1',
        label: 'PLC إشارات المرور',
        x: 470,
        y: 220,
        rotation: 0,
        props: {
          runMode: true,
          plcBrand: 'eaton_easy',
          plcProgram: {
            activeLanguage: 'lad',
            brand: 'eaton_easy',
            rungs: [
              {
                id: 'tf_r1',
                comment: 'مؤقت المرحلة الخضراء T0 = 4 ثوانٍ (تتكرر الدورة بعد T2.Q)',
                contacts: [
                  { id: 'tf1', kind: 'NO', operand: 'I1' },
                  { id: 'tf2', kind: 'NC', operand: 'T2.Q' },
                ],
                coil: { kind: 'TON', operand: 'T0', preset: 4 },
              },
              {
                id: 'tf_r2',
                comment: 'مؤقت المرحلة الصفراء T1 = 2 ثانية بعد انتهاء T0',
                contacts: [
                  { id: 'tf3', kind: 'NO', operand: 'I1' },
                  { id: 'tf4', kind: 'TIMER_Q', operand: 'T0' },
                ],
                coil: { kind: 'TON', operand: 'T1', preset: 2 },
              },
              {
                id: 'tf_r3',
                comment: 'مؤقت المرحلة الحمراء T2 = 4 ثوانٍ بعد انتهاء T1',
                contacts: [
                  { id: 'tf5', kind: 'NO', operand: 'I1' },
                  { id: 'tf6', kind: 'TIMER_Q', operand: 'T1' },
                ],
                coil: { kind: 'TON', operand: 'T2', preset: 4 },
              },
              {
                id: 'tf_r4',
                comment: 'تشغيل الإشارة الخضراء Q1 قبل انتهاء T0',
                contacts: [
                  { id: 'tf7', kind: 'NO', operand: 'I1' },
                  { id: 'tf8', kind: 'NC', operand: 'T0.Q' },
                ],
                coil: { kind: 'COIL', operand: 'Q1' },
              },
              {
                id: 'tf_r5',
                comment: 'تشغيل الإشارة الصفراء Q2 بين T0.Q و T1.Q',
                contacts: [
                  { id: 'tf9', kind: 'NO', operand: 'I1' },
                  { id: 'tf10', kind: 'TIMER_Q', operand: 'T0' },
                  { id: 'tf11', kind: 'NC', operand: 'T1.Q' },
                ],
                coil: { kind: 'COIL', operand: 'Q2' },
              },
              {
                id: 'tf_r6',
                comment: 'تشغيل الإشارة الحمراء Q3 بين T1.Q و T2.Q',
                contacts: [
                  { id: 'tf12', kind: 'NO', operand: 'I1' },
                  { id: 'tf13', kind: 'TIMER_Q', operand: 'T1' },
                  { id: 'tf14', kind: 'NC', operand: 'T2.Q' },
                ],
                coil: { kind: 'COIL', operand: 'Q3' },
              },
            ],
            fbdBlocks: [
              { id: 'B1', type: 'TON', in1: 'I1', preset: 4, outputTag: 'Q2', label: 'Green 4s' },
              { id: 'B2', type: 'NOT', in1: 'B1', outputTag: 'Q1', label: 'Green Active' },
            ],
            stCode: `// تتابع إشارات المرور التلقائي\nTON(T0, IN := I1 AND NOT T2.Q, PT := 4.0);\nTON(T1, IN := I1 AND T0.Q, PT := 2.0);\nTON(T2, IN := I1 AND T1.Q, PT := 4.0);\nQ1 := I1 AND NOT T0.Q;\nQ2 := I1 AND T0.Q AND NOT T1.Q;\nQ3 := I1 AND T1.Q AND NOT T2.Q;`,
          },
        },
      },
      { id: 'hl_green', type: 'pilot_lamp', tag: 'HL1', label: 'أخضر Q1', x: 380, y: 420, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_amber', type: 'pilot_lamp', tag: 'HL2', label: 'أصفر Q2', x: 480, y: 420, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'hl_red', type: 'pilot_lamp', tag: 'HL3', label: 'أحمر Q3', x: 580, y: 420, rotation: 0, props: { lampColor: 'red' } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_trf', toTerminalId: 'L+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'plc_trf', toTerminalId: 'M', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'plc_trf', toTerminalId: '1L', wireType: 'control', waypoints: [{ x: 180, y: 140 }, { x: 380, y: 140 }, { x: 380, y: 295 }, { x: 420, y: 295 }] },
      { id: 'w4', fromComponentId: 'ps24', fromTerminalId: 'P24', toComponentId: 'sa_auto', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w5', fromComponentId: 'sa_auto', fromTerminalId: 'P1', toComponentId: 'plc_trf', toTerminalId: 'I1', wireType: 'control' },
      { id: 'w6', fromComponentId: 'plc_trf', fromTerminalId: 'Q1', toComponentId: 'hl_green', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w7', fromComponentId: 'plc_trf', fromTerminalId: 'Q2', toComponentId: 'hl_amber', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w8', fromComponentId: 'plc_trf', fromTerminalId: 'Q3', toComponentId: 'hl_red', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w9', fromComponentId: 'ps24', fromTerminalId: 'N24', toComponentId: 'hl_green', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 220, y: 480 }, { x: 380, y: 480 }] },
      { id: 'w10', fromComponentId: 'hl_green', fromTerminalId: 'X2', toComponentId: 'hl_amber', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w11', fromComponentId: 'hl_amber', fromTerminalId: 'X2', toComponentId: 'hl_red', toTerminalId: 'X2', wireType: 'N' },
    ],
  },

  // === 13. ELECTRIC HOIST & CRANE WITH BRAKE & DUAL LIMITS ===
  {
    id: 'electric_hoist_crane',
    titleAr: 'دائرة ونش ورافعة شوكية كهربائية صناعية (Hoist & Crane)',
    subtitleAr: 'محرك رفع 3 فاز مع فرامل كهرومغناطيسية وإنترلوك حماية رفع/تنزيل ونهايات مشوار',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'دائرة تشغيل ونش ورافعة كهربائية صناعية شوكية: تحكم كامل باتجاهي الحركة (رفع UP / خفض DOWN) مع إنترلوك كهربائي يمنع تشغيل الاتجاهين معاً، فرامل كهرومغناطيسية تحرر أوتوماتيكياً عند تدوير المحرك، ومفتاحي نهاية مشوار SQ1/SQ2 لمنع تجاوز السقف أو الأرض.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 200, y: 70, rotation: 0, props: {} },
      { id: 'q_pwr', type: 'mcb_3p', tag: 'Q1', label: 'قاطع القدرة 32A', x: 180, y: 170, rotation: 0, props: { initialOn: true, tripCurrent: 32 } },
      { id: 'km_up_p', type: 'contactor_poles', tag: 'KM_UP', label: 'كنتاكتور الرفع', x: 120, y: 290, rotation: 0, props: {} },
      { id: 'km_dn_p', type: 'contactor_poles', tag: 'KM_DN', label: 'كنتاكتور الخفض', x: 260, y: 290, rotation: 0, props: {} },
      { id: 'fr_hoist', type: 'overload_power', tag: 'FR1', label: 'أوفرلود المحرك', x: 180, y: 420, rotation: 0, props: { tripCurrent: 16 } },
      { id: 'hoist_m', type: 'electric_hoist', tag: 'HOIST1', label: 'محرك الونش + الفرامل', x: 180, y: 560, rotation: 0, props: {} },

      // Control Branch
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q2', label: 'قاطع التحكم', x: 520, y: 140, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'es_stop', type: 'estop_nc', tag: 'ES1', label: 'زر طوارئ', x: 520, y: 230, rotation: 0, props: {} },
      { id: 'ls_up', type: 'limit_switch_nc', tag: 'SQ_UP', label: 'نهاية مشوار الرفع', x: 440, y: 330, rotation: 0, props: {} },
      { id: 'sb_up', type: 'pushbutton_no', tag: 'SB_UP', label: 'زر الرفع', x: 440, y: 430, rotation: 0, props: {} },
      { id: 'km_dn_nc', type: 'aux_nc', tag: 'KM_DN', label: 'إنترلوك كهربائي', x: 440, y: 520, rotation: 0, props: {} },
      { id: 'km_up_c', type: 'contactor_coil', tag: 'KM_UP', label: 'ملف الرفع', x: 440, y: 620, rotation: 0, props: { coilVoltage: '220V AC' } },

      { id: 'ls_dn', type: 'limit_switch_nc', tag: 'SQ_DN', label: 'نهاية مشوار التنزيل', x: 620, y: 330, rotation: 0, props: {} },
      { id: 'sb_dn', type: 'pushbutton_no', tag: 'SB_DN', label: 'زر التنزيل', x: 620, y: 430, rotation: 0, props: {} },
      { id: 'km_up_nc', type: 'aux_nc', tag: 'KM_UP', label: 'إنترلوك كهربائي', x: 620, y: 520, rotation: 0, props: {} },
      { id: 'km_dn_c', type: 'contactor_coil', tag: 'KM_DN', label: 'ملف التنزيل', x: 620, y: 620, rotation: 0, props: { coilVoltage: '220V AC' } },
    ],
    wires: [
      // 3-Phase Main Power
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_pwr', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q_pwr', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q_pwr', toTerminalId: '5', wireType: 'L3' },

      // Split to KM_UP
      { id: 'w4', fromComponentId: 'q_pwr', fromTerminalId: '2', toComponentId: 'km_up_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 140, y: 220 }, { x: 80, y: 220 }] },
      { id: 'w5', fromComponentId: 'q_pwr', fromTerminalId: '4', toComponentId: 'km_up_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 180, y: 230 }, { x: 120, y: 230 }] },
      { id: 'w6', fromComponentId: 'q_pwr', fromTerminalId: '6', toComponentId: 'km_up_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 220, y: 240 }, { x: 160, y: 240 }] },

      // Split to KM_DN (Phase Reversal: L1->5, L3->1)
      { id: 'w7', fromComponentId: 'q_pwr', fromTerminalId: '2', toComponentId: 'km_dn_p', toTerminalId: '5', wireType: 'L1', waypoints: [{ x: 140, y: 220 }, { x: 300, y: 220 }] },
      { id: 'w8', fromComponentId: 'q_pwr', fromTerminalId: '4', toComponentId: 'km_dn_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 180, y: 230 }, { x: 260, y: 230 }] },
      { id: 'w9', fromComponentId: 'q_pwr', fromTerminalId: '6', toComponentId: 'km_dn_p', toTerminalId: '1', wireType: 'L3', waypoints: [{ x: 220, y: 240 }, { x: 220, y: 240 }] },

      // Contactor outputs to Overload
      { id: 'w10', fromComponentId: 'km_up_p', fromTerminalId: '2', toComponentId: 'fr_hoist', toTerminalId: '1', wireType: 'L1' },
      { id: 'w11', fromComponentId: 'km_up_p', fromTerminalId: '4', toComponentId: 'fr_hoist', toTerminalId: '3', wireType: 'L2' },
      { id: 'w12', fromComponentId: 'km_up_p', fromTerminalId: '6', toComponentId: 'fr_hoist', toTerminalId: '5', wireType: 'L3' },
      { id: 'w13', fromComponentId: 'km_dn_p', fromTerminalId: '2', toComponentId: 'fr_hoist', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 220, y: 350 }, { x: 140, y: 350 }] },
      { id: 'w14', fromComponentId: 'km_dn_p', fromTerminalId: '4', toComponentId: 'fr_hoist', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 260, y: 360 }, { x: 180, y: 360 }] },
      { id: 'w15', fromComponentId: 'km_dn_p', fromTerminalId: '6', toComponentId: 'fr_hoist', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 300, y: 370 }, { x: 220, y: 370 }] },

      // Overload to Hoist Motor
      { id: 'w16', fromComponentId: 'fr_hoist', fromTerminalId: '2', toComponentId: 'hoist_m', toTerminalId: 'U', wireType: 'L1' },
      { id: 'w17', fromComponentId: 'fr_hoist', fromTerminalId: '4', toComponentId: 'hoist_m', toTerminalId: 'V', wireType: 'L2' },
      { id: 'w18', fromComponentId: 'fr_hoist', fromTerminalId: '6', toComponentId: 'hoist_m', toTerminalId: 'W', wireType: 'L3' },

      // Control Circuit
      { id: 'w19', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 120, y: 100 }, { x: 520, y: 100 }] },
      { id: 'w20', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'es_stop', toTerminalId: '1', wireType: 'control' },
      { id: 'w21', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'ls_up', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 520, y: 280 }, { x: 440, y: 280 }] },
      { id: 'w22', fromComponentId: 'es_stop', fromTerminalId: '2', toComponentId: 'ls_dn', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 520, y: 280 }, { x: 620, y: 280 }] },

      // UP branch
      { id: 'w23', fromComponentId: 'ls_up', fromTerminalId: '22', toComponentId: 'sb_up', toTerminalId: '3', wireType: 'control' },
      { id: 'w24', fromComponentId: 'sb_up', fromTerminalId: '4', toComponentId: 'km_dn_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w25', fromComponentId: 'km_dn_nc', fromTerminalId: '22', toComponentId: 'km_up_c', toTerminalId: 'A1', wireType: 'control' },

      // DOWN branch
      { id: 'w26', fromComponentId: 'ls_dn', fromTerminalId: '22', toComponentId: 'sb_dn', toTerminalId: '3', wireType: 'control' },
      { id: 'w27', fromComponentId: 'sb_dn', fromTerminalId: '4', toComponentId: 'km_up_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w28', fromComponentId: 'km_up_nc', fromTerminalId: '22', toComponentId: 'km_dn_c', toTerminalId: 'A1', wireType: 'control' },

      // Neutral Common
      { id: 'w29', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km_up_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 240, y: 100 }, { x: 380, y: 100 }, { x: 380, y: 680 }, { x: 440, y: 680 }] },
      { id: 'w30', fromComponentId: 'km_up_c', fromTerminalId: 'A2', toComponentId: 'km_dn_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 440, y: 680 }, { x: 620, y: 680 }] },
    ],
  },

  // === 14. CHILLER HVAC WATER SYSTEM ===
  {
    id: 'chiller_hvac_system',
    titleAr: 'شلر تكييف وتبريد مركزي (Water Chiller System)',
    subtitleAr: 'ضاغط حلزوني سكرول 3 فاز + مروحة مكثف + صمام سائل سولينويد + حماية ضغط عالي/منخفض',
    categoryAr: 'التكييف والتبريد والضواغط',
    descriptionAr:
      'دائرة شلر مياه مركزي لأنظمة التكييف والمصانع: تشغيل ضاغط سكرول صناعي ثلاثي الطور مع حماية حرارية، مفتاح ضغط مزدوج HP/LP لحماية خط السحب والطرد، صمام سولينويد خط السائل، ومروحة تبريد المكثف.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 180, y: 70, rotation: 0, props: {} },
      { id: 'q_comp', type: 'mcb_3p', tag: 'Q1', label: 'قاطع الضاغط 25A', x: 160, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'km_comp_p', type: 'contactor_poles', tag: 'KM1', label: 'كنتاكتور الضاغط', x: 160, y: 300, rotation: 0, props: {} },
      { id: 'fr_comp', type: 'overload_power', tag: 'FR1', label: 'أوفرلود الضاغط', x: 160, y: 420, rotation: 0, props: { tripCurrent: 20 } },
      { id: 'comp_3p', type: 'compressor_3ph', tag: 'COMP1', label: 'ضاغط سكرول 380V', x: 160, y: 560, rotation: 0, props: { ratedPowerKw: 7.5 } },
      { id: 'q_fan', type: 'mcb_1p', tag: 'Q2', label: 'قاطع مروحة المكثف', x: 360, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'fan_cond', type: 'condenser_fan', tag: 'FM1', label: 'مروحة المكثف', x: 360, y: 360, rotation: 0, props: {} },
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q3', label: 'قاطع التحكم', x: 560, y: 120, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'th_stat', type: 'thermostat', tag: 'ST1', label: 'ثرموستات حرارة الماء 7°C', x: 560, y: 220, rotation: 0, props: { setpointTemp: 7 } },
      { id: 'hp_lp', type: 'hp_lp_switch', tag: 'KP1', label: 'قاطع ضغط مزدوج HP/LP', x: 560, y: 330, rotation: 0, props: {} },
      { id: 'sol_liq', type: 'solenoid_valve', tag: 'YV1', label: 'صمام سائل التبريد', x: 560, y: 450, rotation: 0, props: {} },
      { id: 'km_comp_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف كنتاكتور الشلر', x: 740, y: 450, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'hl_run', type: 'pilot_lamp', tag: 'HL1', label: 'بيان تشغيل الشلر', x: 740, y: 580, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      // 3ph Compressor Power
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_comp', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q_comp', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q_comp', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q_comp', fromTerminalId: '2', toComponentId: 'km_comp_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q_comp', fromTerminalId: '4', toComponentId: 'km_comp_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q_comp', fromTerminalId: '6', toComponentId: 'km_comp_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km_comp_p', fromTerminalId: '2', toComponentId: 'fr_comp', toTerminalId: '1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km_comp_p', fromTerminalId: '4', toComponentId: 'fr_comp', toTerminalId: '3', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km_comp_p', fromTerminalId: '6', toComponentId: 'fr_comp', toTerminalId: '5', wireType: 'L3' },
      { id: 'w10', fromComponentId: 'fr_comp', fromTerminalId: '2', toComponentId: 'comp_3p', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w11', fromComponentId: 'fr_comp', fromTerminalId: '4', toComponentId: 'comp_3p', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w12', fromComponentId: 'fr_comp', fromTerminalId: '6', toComponentId: 'comp_3p', toTerminalId: 'W1', wireType: 'L3' },

      // Condenser Fan Power
      { id: 'w13', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_fan', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 100, y: 110 }, { x: 360, y: 110 }] },
      { id: 'w14', fromComponentId: 'q_fan', fromTerminalId: '2', toComponentId: 'fan_cond', toTerminalId: 'L', wireType: 'L1' },
      { id: 'w15', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'fan_cond', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 400 }, { x: 360, y: 400 }] },

      // Control Circuit Series (Thermostat -> HP/LP -> Solenoid -> Contactor)
      { id: 'w16', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 100, y: 110 }, { x: 560, y: 110 }] },
      { id: 'w17', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'th_stat', toTerminalId: '1', wireType: 'control' },
      { id: 'w18', fromComponentId: 'th_stat', fromTerminalId: '2', toComponentId: 'hp_lp', toTerminalId: '1', wireType: 'control' },
      { id: 'w19', fromComponentId: 'hp_lp', fromTerminalId: '2', toComponentId: 'sol_liq', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w20', fromComponentId: 'hp_lp', fromTerminalId: '2', toComponentId: 'km_comp_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 560, y: 390 }, { x: 740, y: 390 }] },
      { id: 'w21', fromComponentId: 'km_comp_c', fromTerminalId: 'A1', toComponentId: 'hl_run', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 740, y: 500 }, { x: 740, y: 540 }] },

      // Neutral Common
      { id: 'w22', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'sol_liq', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 500, y: 100 }, { x: 500, y: 490 }, { x: 560, y: 490 }] },
      { id: 'w23', fromComponentId: 'sol_liq', fromTerminalId: 'A2', toComponentId: 'km_comp_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 560, y: 490 }, { x: 740, y: 490 }] },
      { id: 'w24', fromComponentId: 'km_comp_c', fromTerminalId: 'A2', toComponentId: 'hl_run', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 740, y: 490 }, { x: 740, y: 620 }] },
    ],
  },

  // === 15. BLAST CHILLER RAPID SHOCK FREEZER ===
  {
    id: 'blast_chiller_rapid',
    titleAr: 'صاعق تبريد سريع وتجميد فائق (Blast Chiller & Shock Freezer)',
    subtitleAr: 'ضاغط تجميد سريع + مراوح تبخير قوية + دائرة إذابة الثلج بالغاز الساخن والهيتر',
    categoryAr: 'التكييف والتبريد والضواغط',
    descriptionAr:
      'دائرة صاعق تبريد تجاري وصناعي سريع لحفظ الأطعمة وتجميدها السريع: تبريد مكثف بمراوح تبخير عالية التدفق، تايمر ميكانيكي لإذابة الصقيع Defrost Timer، وسخان مبخر مع صمام غاز ساخن لإذابة الثلج دورياً دون التأثير على كفاءة التجميد.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 180, y: 70, rotation: 0, props: {} },
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع الضاغط 32A', x: 160, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 32 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'كنتاكتور الضاغط', x: 160, y: 300, rotation: 0, props: {} },
      { id: 'comp_frz', type: 'compressor_3ph', tag: 'COMP_BLAST', label: 'ضاغط التجميد الفائق', x: 160, y: 450, rotation: 0, props: { ratedPowerKw: 8.0 } },
      { id: 'q2', type: 'mcb_1p', tag: 'Q2', label: 'قاطع مروحة المبخر', x: 360, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 10 } },
      { id: 'fan_evap', type: 'evaporator_fan', tag: 'FM_EVAP', label: 'مروحة المبخر القوية', x: 360, y: 320, rotation: 0, props: {} },
      { id: 'q3', type: 'mcb_1p', tag: 'Q3', label: 'قاطع سخان الإذابة', x: 540, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'htr_def', type: 'defrost_heater', tag: 'ED1', label: 'سخان إذابة الثلج', x: 540, y: 320, rotation: 0, props: { ratedPowerKw: 3.5 } },
      { id: 'dt_timer', type: 'defrost_timer', tag: 'TD1', label: 'تايمر الصاعق الإلكتروني', x: 740, y: 220, rotation: 0, props: { coolSeconds: 12, defrostSeconds: 6 } },
      { id: 'sol_def', type: 'solenoid_valve', tag: 'YV_HOT', label: 'صمام إذابة الصقيع', x: 740, y: 380, rotation: 0, props: {} },
      { id: 'hl_chill', type: 'pilot_lamp', tag: 'HL1', label: 'بيان الصعق النشط', x: 360, y: 480, rotation: 0, props: { lampColor: 'blue' } },
    ],
    wires: [
      // Compressor 3ph power
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'comp_frz', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'comp_frz', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'comp_frz', toTerminalId: 'W1', wireType: 'L3' },

      // Timer Supply
      { id: 'w10', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'dt_timer', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 100, y: 110 }, { x: 700, y: 110 }] },
      { id: 'w11', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'dt_timer', toTerminalId: '1', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 740, y: 100 }] },

      // Cooling Cycle (Pin 4 -> Evaporator Fan + Compressor + Blue Lamp)
      { id: 'w12', fromComponentId: 'dt_timer', fromTerminalId: '4', toComponentId: 'fan_evap', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 720, y: 280 }, { x: 360, y: 280 }] },
      { id: 'w13', fromComponentId: 'fan_evap', fromTerminalId: 'L', toComponentId: 'hl_chill', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w14', fromComponentId: 'dt_timer', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 720, y: 280 }, { x: 100, y: 280 }, { x: 100, y: 260 }] },

      // Defrost Cycle (Pin 2 -> Defrost Heater + Hot Gas Solenoid)
      { id: 'w15', fromComponentId: 'dt_timer', fromTerminalId: '2', toComponentId: 'htr_def', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 760, y: 280 }, { x: 540, y: 280 }] },
      { id: 'w16', fromComponentId: 'dt_timer', fromTerminalId: '2', toComponentId: 'sol_def', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 760, y: 280 }, { x: 740, y: 280 }, { x: 740, y: 340 }] },

      // Common Neutral Return
      { id: 'w17', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'fan_evap', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 360 }, { x: 360, y: 360 }] },
      { id: 'w18', fromComponentId: 'fan_evap', fromTerminalId: 'N', toComponentId: 'hl_chill', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w19', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'htr_def', toTerminalId: '2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 540, y: 100 }, { x: 540, y: 360 }] },
      { id: 'w20', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'sol_def', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 800, y: 100 }, { x: 800, y: 420 }, { x: 740, y: 420 }] },
    ],
  },

  // === 16. CENTRAL COLD STORAGE ROOM WITH PUMP DOWN ===
  {
    id: 'central_cold_room',
    titleAr: 'غرفة تبريد مركزية وثلاجة تجارية للمستودعات (Cold Storage Room)',
    subtitleAr: 'نظام Pump-Down كامل مع ثرموستات رقمي، سولينويد سائل، مراوح مبخر، وهيتر باب',
    categoryAr: 'التكييف والتبريد والضواغط',
    descriptionAr:
      'الدائرة القياسية المعتمدة عالمياً لغرف التبريد التجارية بنظام Pump Down: عندما تصل الغرفة لدرجة الحرارة المطلوبة يفصل الثرموستات صمام السولينويد، ليستمر الضاغط بسحب الفريون حتى ينخفض الضغط ويفصل مفتاح LP أوتوماتيكياً لحماية الضاغط من عودة سائل التبريد.',
    components: [
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V', x: 180, y: 70, rotation: 0, props: {} },
      { id: 'q_pwr', type: 'mcb_3p', tag: 'Q1', label: 'قاطع الضاغط 25A', x: 160, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'km_pwr', type: 'contactor_poles', tag: 'KM1', label: 'كنتاكتور الضاغط', x: 160, y: 300, rotation: 0, props: {} },
      { id: 'comp_unit', type: 'compressor_3ph', tag: 'COMP_COLD', label: 'ضاغط غرفة التبريد', x: 160, y: 450, rotation: 0, props: { ratedPowerKw: 5.5 } },
      { id: 'q_fan', type: 'mcb_1p', tag: 'Q2', label: 'قاطع مروحة المبخر', x: 360, y: 180, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'evap_fan', type: 'evaporator_fan', tag: 'FM_EVAP', label: 'مروحة المبخر الداخلية', x: 360, y: 320, rotation: 0, props: {} },
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q3', label: 'قاطع التحكم', x: 540, y: 120, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'room_th', type: 'thermostat', tag: 'ST_ROOM', label: 'ثرموستات الغرفة (+2°C)', x: 540, y: 220, rotation: 0, props: { setpointTemp: 2 } },
      { id: 'sol_pdown', type: 'solenoid_valve', tag: 'YV_LIQ', label: 'صمام السائل Pump Down', x: 540, y: 340, rotation: 0, props: {} },
      { id: 'lp_sw', type: 'hp_lp_switch', tag: 'KP_LP', label: 'قاطع الضغط المنخفض LP', x: 720, y: 220, rotation: 0, props: {} },
      { id: 'km_comp_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف الضاغط', x: 720, y: 350, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'door_htr', type: 'heater_1ph', tag: 'E_DOOR', label: 'سخان إطار الباب مانع التكثف', x: 540, y: 470, rotation: 0, props: { ratedPowerKw: 0.3 } },
      { id: 'hl_cold', type: 'pilot_lamp', tag: 'HL1', label: 'بيان تشغيل التبريد', x: 720, y: 470, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      // 3ph Compressor Power
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_pwr', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q_pwr', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q_pwr', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q_pwr', fromTerminalId: '2', toComponentId: 'km_pwr', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q_pwr', fromTerminalId: '4', toComponentId: 'km_pwr', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q_pwr', fromTerminalId: '6', toComponentId: 'km_pwr', toTerminalId: '5', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'km_pwr', fromTerminalId: '2', toComponentId: 'comp_unit', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km_pwr', fromTerminalId: '4', toComponentId: 'comp_unit', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km_pwr', fromTerminalId: '6', toComponentId: 'comp_unit', toTerminalId: 'W1', wireType: 'L3' },

      // Evaporator Fan continuous run
      { id: 'w10', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_fan', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 100, y: 110 }, { x: 360, y: 110 }] },
      { id: 'w11', fromComponentId: 'q_fan', fromTerminalId: '2', toComponentId: 'evap_fan', toTerminalId: 'L', wireType: 'L1' },
      { id: 'w12', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'evap_fan', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 300, y: 100 }, { x: 300, y: 360 }, { x: 360, y: 360 }] },

      // Pump-Down Logic: Room Thermostat directly controls Solenoid Valve
      { id: 'w13', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 100, y: 110 }, { x: 540, y: 110 }] },
      { id: 'w14', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'room_th', toTerminalId: '1', wireType: 'control' },
      { id: 'w15', fromComponentId: 'room_th', fromTerminalId: '2', toComponentId: 'sol_pdown', toTerminalId: 'A1', wireType: 'control' },

      // LP Switch directly controls Compressor Contactor KM1 and Indicator
      { id: 'w16', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'lp_sw', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 540, y: 160 }, { x: 720, y: 160 }] },
      { id: 'w17', fromComponentId: 'lp_sw', fromTerminalId: '2', toComponentId: 'km_comp_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w18', fromComponentId: 'km_comp_c', fromTerminalId: 'A1', toComponentId: 'hl_cold', toTerminalId: 'X1', wireType: 'control' },

      // Door Frame Anti-Sweat Heater
      { id: 'w19', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'door_htr', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 540, y: 160 }, { x: 480, y: 160 }, { x: 480, y: 430 }, { x: 540, y: 430 }] },

      // Neutral Common Returns
      { id: 'w20', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'sol_pdown', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 600, y: 100 }, { x: 600, y: 380 }, { x: 540, y: 380 }] },
      { id: 'w21', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km_comp_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 780, y: 100 }, { x: 780, y: 390 }, { x: 720, y: 390 }] },
      { id: 'w22', fromComponentId: 'km_comp_c', fromTerminalId: 'A2', toComponentId: 'hl_cold', toTerminalId: 'X2', wireType: 'N' },
      { id: 'w23', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'door_htr', toTerminalId: '2', wireType: 'N', waypoints: [{ x: 220, y: 100 }, { x: 600, y: 100 }, { x: 600, y: 510 }, { x: 540, y: 510 }] },
    ],
  },

  // === 17. TOYOTA 48V BATTERY ELECTRIC HYDRAULIC FORKLIFT ===
  {
    id: 'toyota_forklift_48v',
    titleAr: 'رافعة هيدروليكية تويوتا شوكية على بطاريات 48 فولت',
    subtitleAr: 'حزمة بطاريات 48V + كمبيوتر Toyota SAS + 3 صمامات هيدروليك + سكاكين رفع (أعلى/جنب/إمالة)',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'الدائرة الكهربائية والهيدروليكية الكاملة لرافعة شوكية تويوتا الكهربائية (Toyota 8FB 48V): بطارية جر 48V، مفتاح طوارئ وفيوز 250A، سويتش مفتاح التشغيل وحساس المقعد (Deadman)، كمبيوتر الأمان Toyota SAS، مضخة هيدروليك 185 بار مع صمام أمان وساعة ضغط، وثلاثة أذرع وصمامات هيدروليك 4/3 مستقلة لتحريك سكاكين الرفع (رفع للأعلى/تنزيل، إزاحة للجنب يمين/يسار، وإمالة الصاري للأمام/الخلف).',
    components: [
      // 48V Traction Battery & Main Protection (Left Column)
      { id: 'gb1', type: 'supply_dc48', tag: 'GB1', label: 'بطارية تويوتا 48V (600Ah)', x: 120, y: 80, rotation: 0, props: {} },
      { id: 'es_main', type: 'estop_nc', tag: 'EMG', label: 'مفتاح فصل طوارئ البطارية', x: 120, y: 210, rotation: 0, props: {} },
      { id: 'f1', type: 'fuse', tag: 'FU1', label: 'فيوز رئيسي 250A', x: 120, y: 330, rotation: 0, props: { tripCurrent: 250 } },

      // Cabin Ignition, Deadman Seat Switch & Indicators (Top Row)
      { id: 'sw_key', type: 'selector_switch', tag: 'KEY', label: 'مفتاح الكونتاكت (KEY)', x: 340, y: 80, rotation: 0, props: { initialPos: 1 } },
      { id: 'sb_seat', type: 'limit_switch_no', tag: 'SEAT', label: 'حساس مقعد السائق (Deadman)', x: 490, y: 80, rotation: 0, props: { initialOn: true } },
      { id: 'hl_sas', type: 'pilot_lamp', tag: 'HL_SAS', label: 'بيان نظام SAS نشط', x: 640, y: 80, rotation: 0, props: { lampColor: 'green' } },
      { id: 'hl_pmp', type: 'pilot_lamp', tag: 'HL_PMP', label: 'بيان مضخة الهيدروليك 48V', x: 780, y: 80, rotation: 0, props: { lampColor: 'amber' } },

      // Toyota SAS 48V ECU
      { id: 'ecu1', type: 'forklift_controller_48v', tag: 'ECU1', label: 'كمبيوتر Toyota SAS 48V', x: 430, y: 260, rotation: 0, props: { runMode: true } },

      // 3 Cabin Hydraulic Lever Switches (Lift, Side-Shift, Tilt)
      { id: 'sa_lift', type: 'selector_switch', tag: 'SA_LIFT', label: 'ذراع الرفع (1:أعلى / 2:تنزيل)', x: 340, y: 410, rotation: 0, props: { initialPos: 0 } },
      { id: 'sa_shift', type: 'selector_switch', tag: 'SA_SHIFT', label: 'ذراع الجنب (1:يمين / 2:يسار)', x: 560, y: 410, rotation: 0, props: { initialPos: 0 } },
      { id: 'sa_tilt', type: 'selector_switch', tag: 'SA_TILT', label: 'ذراع الإمالة (1:أمام / 2:خلف)', x: 780, y: 410, rotation: 0, props: { initialPos: 0 } },

      // Hydraulic Power Unit (Pump, Tank, Relief Valve, Gauge)
      { id: 'pmp_hyd', type: 'hydraulic_pump', tag: 'PMP1', label: 'مضخة هيدروليك 48V DC', x: 120, y: 510, rotation: 0, props: { ratedPowerKw: 8.5, maxPressureBar: 185, flowLpm: 35 } },
      { id: 'tank_hyd', type: 'hydraulic_tank', tag: 'HTK1', label: 'خزان الزيت الهيدروليكي', x: 120, y: 680, rotation: 0, props: {} },
      { id: 'prv1', type: 'pressure_relief_valve', tag: 'PRV1', label: 'صمام أمان 175 Bar', x: 240, y: 560, rotation: 0, props: { setPressureBar: 175 } },
      { id: 'pg_mast', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة ضغط الزيت الرئيسي', x: 240, y: 680, rotation: 0, props: { maxPressureBar: 250 } },

      // 3-Spool 4/3 Hydraulic Directional Valve Manifold Bank
      { id: 'hv_lift', type: 'valve_4_3_hyd', tag: 'HV_LIFT', label: 'صمام الرفع العمودي 4/3', x: 380, y: 590, rotation: 0, props: { coilVoltage: '48V DC' } },
      { id: 'hv_shift', type: 'valve_4_3_hyd', tag: 'HV_SHIFT', label: 'صمام الإزاحة الجانبية 4/3', x: 600, y: 590, rotation: 0, props: { coilVoltage: '48V DC' } },
      { id: 'hv_tilt', type: 'valve_4_3_hyd', tag: 'HV_TILT', label: 'صمام إمالة الصاري 4/3', x: 820, y: 590, rotation: 0, props: { coilVoltage: '48V DC' } },

      // Realistic Toyota 8FB Forklift Mast, Carriage & 3-Axis Forks
      { id: 'fork1', type: 'forklift_mast_forks', tag: 'FORK1', label: 'صاري وسكاكين الرفع تويوتا (رفع / جنب / إمالة)', x: 1070, y: 210, rotation: 0, props: { boreMm: 80, rodMm: 45, strokeMm: 4500, loadFactor: 1 } },
    ],
    wires: [
      // 48V Main Battery -> E-Stop -> 250A Fuse -> ECU B+ & ESTOP
      { id: 'w1', fromComponentId: 'gb1', fromTerminalId: 'P48', toComponentId: 'es_main', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 85, y: 145 }, { x: 120, y: 145 }] },
      { id: 'w2', fromComponentId: 'es_main', fromTerminalId: '2', toComponentId: 'f1', toTerminalId: '1', wireType: 'control' },
      { id: 'w3', fromComponentId: 'f1', fromTerminalId: '2', toComponentId: 'ecu1', toTerminalId: 'B+', wireType: 'control', waypoints: [{ x: 120, y: 385 }, { x: 250, y: 385 }, { x: 250, y: 175 }, { x: 360, y: 175 }] },
      { id: 'w4', fromComponentId: 'f1', fromTerminalId: '2', toComponentId: 'ecu1', toTerminalId: 'ESTOP', wireType: 'control', waypoints: [{ x: 120, y: 385 }, { x: 250, y: 385 }, { x: 250, y: 175 }, { x: 500, y: 175 }] },
      { id: 'w5', fromComponentId: 'gb1', fromTerminalId: 'N48', toComponentId: 'ecu1', toTerminalId: 'B-', wireType: 'N', waypoints: [{ x: 155, y: 155 }, { x: 385, y: 155 }] },

      // Key Ignition & Seat Deadman Safety Loop
      { id: 'w6', fromComponentId: 'f1', fromTerminalId: '2', toComponentId: 'sw_key', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 120, y: 385 }, { x: 250, y: 385 }, { x: 250, y: 20 }, { x: 340, y: 20 }] },
      { id: 'w7', fromComponentId: 'sw_key', fromTerminalId: 'P1', toComponentId: 'ecu1', toTerminalId: 'KEY', wireType: 'control', waypoints: [{ x: 320, y: 140 }, { x: 415, y: 140 }] },
      { id: 'w8', fromComponentId: 'sw_key', fromTerminalId: 'P1', toComponentId: 'sb_seat', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 320, y: 140 }, { x: 420, y: 140 }, { x: 420, y: 25 }, { x: 490, y: 25 }] },
      { id: 'w9', fromComponentId: 'sb_seat', fromTerminalId: '14', toComponentId: 'ecu1', toTerminalId: 'DEADMAN', wireType: 'control', waypoints: [{ x: 490, y: 140 }, { x: 475, y: 140 }] },

      // SAS Ready & Pump Active Indicator Lamps
      { id: 'w10', fromComponentId: 'sw_key', fromTerminalId: 'P1', toComponentId: 'hl_sas', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 320, y: 140 }, { x: 420, y: 140 }, { x: 420, y: 25 }, { x: 640, y: 25 }] },
      { id: 'w11', fromComponentId: 'hl_sas', fromTerminalId: 'X2', toComponentId: 'ecu1', toTerminalId: 'B-', wireType: 'N', waypoints: [{ x: 640, y: 155 }, { x: 385, y: 155 }] },
      { id: 'w12', fromComponentId: 'ecu1', fromTerminalId: 'PUMP_OUT', toComponentId: 'hl_pmp', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 380, y: 340 }, { x: 705, y: 340 }, { x: 705, y: 25 }, { x: 780, y: 25 }] },
      { id: 'w13', fromComponentId: 'hl_pmp', fromTerminalId: 'X2', toComponentId: 'ecu1', toTerminalId: 'B-', wireType: 'N', waypoints: [{ x: 780, y: 155 }, { x: 385, y: 155 }] },

      // ECU -> 48V Hydraulic Pump Motor Power
      { id: 'w14', fromComponentId: 'ecu1', fromTerminalId: 'PUMP_OUT', toComponentId: 'pmp_hyd', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 380, y: 340 }, { x: 215, y: 340 }, { x: 215, y: 445 }, { x: 80, y: 445 }] },
      { id: 'w15', fromComponentId: 'ecu1', fromTerminalId: 'B-', toComponentId: 'pmp_hyd', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 385, y: 155 }, { x: 230, y: 155 }, { x: 230, y: 455 }, { x: 120, y: 455 }] },

      // ECU Valve Enable -> 3 Cabin Lever Switches (COM)
      { id: 'w16', fromComponentId: 'ecu1', fromTerminalId: 'LIFT_VALVE', toComponentId: 'sa_lift', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 415, y: 350 }, { x: 340, y: 350 }] },
      { id: 'w17', fromComponentId: 'ecu1', fromTerminalId: 'LIFT_VALVE', toComponentId: 'sa_shift', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 415, y: 350 }, { x: 560, y: 350 }] },
      { id: 'w18', fromComponentId: 'ecu1', fromTerminalId: 'LIFT_VALVE', toComponentId: 'sa_tilt', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 415, y: 350 }, { x: 780, y: 350 }] },

      // Lever Switches -> 3x 4/3 Solenoid Coils (A/B directions)
      { id: 'w19', fromComponentId: 'sa_lift', fromTerminalId: 'P1', toComponentId: 'hv_lift', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 320, y: 495 }, { x: 320, y: 550 }] },
      { id: 'w20', fromComponentId: 'sa_lift', fromTerminalId: 'P2', toComponentId: 'hv_lift', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 360, y: 495 }, { x: 440, y: 495 }] },
      { id: 'w21', fromComponentId: 'sa_shift', fromTerminalId: 'P1', toComponentId: 'hv_shift', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 540, y: 495 }, { x: 540, y: 550 }] },
      { id: 'w22', fromComponentId: 'sa_shift', fromTerminalId: 'P2', toComponentId: 'hv_shift', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 580, y: 495 }, { x: 660, y: 495 }] },
      { id: 'w23', fromComponentId: 'sa_tilt', fromTerminalId: 'P1', toComponentId: 'hv_tilt', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 760, y: 495 }, { x: 760, y: 550 }] },
      { id: 'w24', fromComponentId: 'sa_tilt', fromTerminalId: 'P2', toComponentId: 'hv_tilt', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 800, y: 495 }, { x: 880, y: 495 }] },

      // 48V Return (B-) Bus to All 6 Valve Solenoids
      { id: 'w25', fromComponentId: 'pmp_hyd', fromTerminalId: 'N', toComponentId: 'hv_lift', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 120, y: 455 }, { x: 290, y: 455 }, { x: 290, y: 650 }, { x: 320, y: 650 }] },
      { id: 'w26', fromComponentId: 'hv_lift', fromTerminalId: 'Y1B', toComponentId: 'hv_lift', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 320, y: 650 }, { x: 440, y: 650 }] },
      { id: 'w27', fromComponentId: 'hv_lift', fromTerminalId: 'Y2B', toComponentId: 'hv_shift', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 440, y: 650 }, { x: 540, y: 650 }] },
      { id: 'w28', fromComponentId: 'hv_shift', fromTerminalId: 'Y1B', toComponentId: 'hv_shift', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 540, y: 650 }, { x: 660, y: 650 }] },
      { id: 'w29', fromComponentId: 'hv_shift', fromTerminalId: 'Y2B', toComponentId: 'hv_tilt', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 660, y: 650 }, { x: 760, y: 650 }] },
      { id: 'w30', fromComponentId: 'hv_tilt', fromTerminalId: 'Y1B', toComponentId: 'hv_tilt', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 760, y: 650 }, { x: 880, y: 650 }] },

      // Hydraulic Oil Supply: Tank -> Pump -> Relief Valve -> Gauge -> 3-Spool Manifold (P)
      { id: 'w31', fromComponentId: 'tank_hyd', fromTerminalId: 'OUT', toComponentId: 'pmp_hyd', toTerminalId: 'T', wireType: 'hydraulic' },
      { id: 'w32', fromComponentId: 'pmp_hyd', fromTerminalId: 'P', toComponentId: 'prv1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 160, y: 580 }, { x: 195, y: 580 }, { x: 195, y: 505 }, { x: 240, y: 505 }] },
      { id: 'w33', fromComponentId: 'prv1', fromTerminalId: 'T', toComponentId: 'tank_hyd', toTerminalId: 'RET', wireType: 'hydraulic', waypoints: [{ x: 240, y: 620 }, { x: 160, y: 620 }] },
      { id: 'w34', fromComponentId: 'pmp_hyd', fromTerminalId: 'P', toComponentId: 'pg_mast', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 160, y: 580 }, { x: 195, y: 580 }, { x: 195, y: 740 }, { x: 240, y: 740 }] },
      { id: 'w35', fromComponentId: 'pmp_hyd', fromTerminalId: 'P', toComponentId: 'hv_lift', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 160, y: 580 }, { x: 295, y: 580 }, { x: 295, y: 670 }, { x: 360, y: 670 }] },
      { id: 'w36', fromComponentId: 'hv_lift', fromTerminalId: 'P', toComponentId: 'hv_shift', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 360, y: 670 }, { x: 580, y: 670 }] },
      { id: 'w37', fromComponentId: 'hv_shift', fromTerminalId: 'P', toComponentId: 'hv_tilt', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 580, y: 670 }, { x: 800, y: 670 }] },

      // Hydraulic Oil Return Header (T -> Tank)
      { id: 'w38', fromComponentId: 'hv_tilt', fromTerminalId: 'T', toComponentId: 'hv_shift', toTerminalId: 'T', wireType: 'hydraulic', waypoints: [{ x: 840, y: 690 }, { x: 620, y: 690 }] },
      { id: 'w39', fromComponentId: 'hv_shift', fromTerminalId: 'T', toComponentId: 'hv_lift', toTerminalId: 'T', wireType: 'hydraulic', waypoints: [{ x: 620, y: 690 }, { x: 400, y: 690 }] },
      { id: 'w40', fromComponentId: 'hv_lift', fromTerminalId: 'T', toComponentId: 'tank_hyd', toTerminalId: 'RET', wireType: 'hydraulic', waypoints: [{ x: 400, y: 690 }, { x: 280, y: 690 }, { x: 280, y: 620 }, { x: 160, y: 620 }] },

      // Hydraulic Hoses to Toyota Forklift Mast & Forks (LA/LB Lift, SA/SB Side-Shift, TA/TB Tilt)
      { id: 'w41', fromComponentId: 'hv_lift', fromTerminalId: 'A', toComponentId: 'fork1', toTerminalId: 'LA', wireType: 'hydraulic', waypoints: [{ x: 360, y: 525 }, { x: 490, y: 525 }, { x: 490, y: 470 }, { x: 945, y: 470 }] },
      { id: 'w42', fromComponentId: 'hv_lift', fromTerminalId: 'B', toComponentId: 'fork1', toTerminalId: 'LB', wireType: 'hydraulic', waypoints: [{ x: 400, y: 515 }, { x: 500, y: 515 }, { x: 500, y: 455 }, { x: 995, y: 455 }] },
      { id: 'w43', fromComponentId: 'hv_shift', fromTerminalId: 'A', toComponentId: 'fork1', toTerminalId: 'SA', wireType: 'hydraulic', waypoints: [{ x: 580, y: 525 }, { x: 710, y: 525 }, { x: 710, y: 440 }, { x: 1045, y: 440 }] },
      { id: 'w44', fromComponentId: 'hv_shift', fromTerminalId: 'B', toComponentId: 'fork1', toTerminalId: 'SB', wireType: 'hydraulic', waypoints: [{ x: 620, y: 515 }, { x: 720, y: 515 }, { x: 720, y: 425 }, { x: 1095, y: 425 }] },
      { id: 'w45', fromComponentId: 'hv_tilt', fromTerminalId: 'A', toComponentId: 'fork1', toTerminalId: 'TA', wireType: 'hydraulic', waypoints: [{ x: 800, y: 525 }, { x: 915, y: 525 }, { x: 915, y: 410 }, { x: 1145, y: 410 }] },
      { id: 'w46', fromComponentId: 'hv_tilt', fromTerminalId: 'B', toComponentId: 'fork1', toTerminalId: 'TB', wireType: 'hydraulic', waypoints: [{ x: 840, y: 515 }, { x: 925, y: 515 }, { x: 925, y: 395 }, { x: 1195, y: 395 }] },
    ],
  },

  // === 18. BASIC HYDRAULIC CIRCUIT - WORKING PRINCIPLE CUTAWAY DISPLAY ===
  {
    id: 'hydraulic_cutaway_basic',
    titleAr: 'دائرة هيدروليك أساسية — مبدأ العمل المقطعي (Cutaway Display)',
    subtitleAr: 'خزان بفلتر سحب + محرك ومضخة + ساعة ضغط + صمام تنفيس + صمام 4/3 + خانق أحادي + فلتر راجع + أسطوانة',
    categoryAr: 'النيوماتيك والهيدروليك',
    descriptionAr:
      'محاكاة تعليمية مقطعية لمبدأ عمل الدائرة الهيدروليكية الأساسية: خزان زيت مع فلتر امتصاص، محرك ومضخة زيت بكوبلنغ، ساعة قياس الضغط، صمام أمان وتنفيس الضغط بنابض، صمام توجيه 4/3 بملفين، صمام خانق أحادي الاتجاه لتنظيم سرعة الأسطوانة مزدوجة الفعل، وفلتر تنقية خط الراجع مع أسهم تدفق الزيت الحية.',
    components: [
      // Electrical 220V Drive & Valve Selector (Far Left)
      { id: 'sup1', type: 'supply_1ph', tag: 'X1', label: 'تغذية 220V', x: 90, y: 90, rotation: 0, props: {} },
      { id: 'mcb1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع التشغيل (25A)', x: 90, y: 215, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'sa1', type: 'selector_switch', tag: 'SA1', label: 'توجيه الصمام (1:تمدد / 2:رجوع)', x: 90, y: 355, rotation: 0, props: { initialPos: 1 } },

      // Top Double-Acting Cutaway Hydraulic Cylinder & One-Way Throttle Valve
      { id: 'cyl1', type: 'cylinder_double', tag: 'CYL1', label: 'أسطوانة هيدروليك مزدوجة الفعل', x: 560, y: 110, rotation: 0, props: { boreMm: 63, rodMm: 32, strokeMm: 300, medium: 'oil' } },
      { id: 'fc1', type: 'flow_control_valve', tag: 'FC1', label: 'صمام خانق أحادي الاتجاه', x: 600, y: 240, rotation: 0, props: { flowPct: 55, medium: 'oil' } },

      // Center 4/3 Directional Cutaway Solenoid Valve
      { id: 'hv1', type: 'valve_4_3_hyd', tag: 'HV1', label: 'صمام توجيه 4/3 مقطعي', x: 540, y: 360, rotation: 0, props: { coilVoltage: '220V AC', medium: 'oil' } },

      // Hydraulic Power Unit, Pressure Gauge, Relief Valve, Return Filter & Reservoir
      { id: 'pmp1', type: 'hydraulic_pump', tag: 'PMP1', label: 'محرك + كوبلنغ + مضخة هيدروليك', x: 280, y: 500, rotation: 0, props: { ratedPowerKw: 2.2, maxPressureBar: 165, flowLpm: 28 } },
      { id: 'pg1', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة ضغط الزيت', x: 410, y: 480, rotation: 0, props: { maxPressureBar: 200 } },
      { id: 'prv1', type: 'pressure_relief_valve', tag: 'PRV1', label: 'صمام تنفيس الضغط (Relief)', x: 720, y: 500, rotation: 0, props: { setPressureBar: 140 } },
      { id: 'flt1', type: 'hydraulic_return_filter', tag: 'FLT1', label: 'فلتر زيت خط الراجع', x: 840, y: 620, rotation: 0, props: { medium: 'oil' } },
      { id: 'tank1', type: 'hydraulic_tank', tag: 'HTK1', label: 'خزان الزيت + فلتر السحب', x: 280, y: 690, rotation: 0, props: {} },
    ],
    wires: [
      // Electrical 220V Circuit
      { id: 'w1', fromComponentId: 'sup1', fromTerminalId: 'L', toComponentId: 'mcb1', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 50, y: 155 }, { x: 90, y: 155 }] },
      { id: 'w2', fromComponentId: 'mcb1', fromTerminalId: '2', toComponentId: 'sa1', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w3', fromComponentId: 'mcb1', fromTerminalId: '2', toComponentId: 'pmp1', toTerminalId: 'L', wireType: 'control', waypoints: [{ x: 90, y: 285 }, { x: 240, y: 285 }] },
      { id: 'w4', fromComponentId: 'sup1', fromTerminalId: 'N', toComponentId: 'pmp1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 90, y: 145 }, { x: 280, y: 145 }] },

      // Valve Solenoid Control (SA1 -> Y1 / Y2)
      { id: 'w5', fromComponentId: 'sa1', fromTerminalId: 'P1', toComponentId: 'hv1', toTerminalId: 'Y1A', wireType: 'control', waypoints: [{ x: 70, y: 425 }, { x: 430, y: 425 }, { x: 430, y: 320 }] },
      { id: 'w6', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'hv1', toTerminalId: 'Y2A', wireType: 'control', waypoints: [{ x: 110, y: 435 }, { x: 450, y: 435 }, { x: 450, y: 295 }, { x: 600, y: 295 }] },
      { id: 'w7', fromComponentId: 'pmp1', fromTerminalId: 'N', toComponentId: 'hv1', toTerminalId: 'Y1B', wireType: 'N', waypoints: [{ x: 280, y: 445 }, { x: 480, y: 445 }] },
      { id: 'w8', fromComponentId: 'hv1', fromTerminalId: 'Y1B', toComponentId: 'hv1', toTerminalId: 'Y2B', wireType: 'N', waypoints: [{ x: 480, y: 420 }, { x: 600, y: 420 }] },

      // Suction Pipe: Tank -> Pump
      { id: 'w9', fromComponentId: 'tank1', fromTerminalId: 'OUT', toComponentId: 'pmp1', toTerminalId: 'T', wireType: 'hydraulic' },

      // High-Pressure Supply: Pump -> Pressure Gauge + 4/3 Valve (P) + Relief Valve (P)
      { id: 'w10', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 320, y: 565 }, { x: 410, y: 565 }] },
      { id: 'w11', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'hv1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 320, y: 565 }, { x: 520, y: 565 }] },
      { id: 'w12', fromComponentId: 'pmp1', fromTerminalId: 'P', toComponentId: 'prv1', toTerminalId: 'P', wireType: 'hydraulic', waypoints: [{ x: 320, y: 565 }, { x: 650, y: 565 }, { x: 650, y: 440 }, { x: 720, y: 440 }] },

      // Return Oil Lines: 4/3 Valve (T) & Relief Valve (T) -> Return Oil Filter -> Tank
      { id: 'w13', fromComponentId: 'hv1', fromTerminalId: 'T', toComponentId: 'flt1', toTerminalId: 'IN', wireType: 'hydraulic', waypoints: [{ x: 560, y: 430 }, { x: 840, y: 430 }] },
      { id: 'w14', fromComponentId: 'prv1', fromTerminalId: 'T', toComponentId: 'flt1', toTerminalId: 'IN', wireType: 'hydraulic', waypoints: [{ x: 720, y: 560 }, { x: 840, y: 560 }] },
      { id: 'w15', fromComponentId: 'flt1', fromTerminalId: 'OUT', toComponentId: 'tank1', toTerminalId: 'RET', wireType: 'hydraulic', waypoints: [{ x: 840, y: 695 }, { x: 320, y: 695 }] },

      // Actuator Lines: 4/3 Valve A -> Cylinder A, 4/3 Valve B -> One-Way Throttle -> Cylinder B
      { id: 'w16', fromComponentId: 'hv1', fromTerminalId: 'A', toComponentId: 'cyl1', toTerminalId: 'A', wireType: 'hydraulic', waypoints: [{ x: 520, y: 240 }, { x: 500, y: 240 }] },
      { id: 'w17', fromComponentId: 'hv1', fromTerminalId: 'B', toComponentId: 'fc1', toTerminalId: 'IN', wireType: 'hydraulic', waypoints: [{ x: 560, y: 295 }, { x: 600, y: 295 }] },
      { id: 'w18', fromComponentId: 'fc1', fromTerminalId: 'OUT', toComponentId: 'cyl1', toTerminalId: 'B', wireType: 'hydraulic' },
    ],
  },

  // === 19. 3D HELICAL GEARBOX MECHANISM ASSEMBLY & EXPLODED VIEW ===
  {
    id: 'gearbox_mechanism_assembly',
    titleAr: 'تجميع ميكانزم صندوق تروس حلزوني 3D (Gearbox Assembly)',
    subtitleAr: 'محرك ثلاثي الطور + تروس حلزونية متعشقة + أعمدة مسننة + رولمان بلي + تفكيك الأجزاء 3D',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'نموذج ميكانزم صناعي ثلاثي الأبعاد لصندوق تروس حلزوني بنسبة تخفيض 7.5:1 مع دائرة تشغيل كنتاكتور وحماية أوفرلود. افتح المعاينة ثلاثية الأبعاد 3D واستخدم شريط "تفكيك الأجزاء 3D" لفصل الأغطية، التروس، الأعمدة المسننة، الرولمان بلي، مانع التسرب، والمسامير أثناء الدوران الحي.',
    components: [
      { id: 'sup_g', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 3Ph', x: 180, y: 80, rotation: 0, props: {} },
      { id: 'q_g', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي 3P', x: 180, y: 210, rotation: 0, props: { initialOn: true } },
      { id: 'km_p', type: 'contactor_poles', tag: 'KM1', label: 'أقطاب الكنتاكتور', x: 180, y: 340, rotation: 0, props: {} },
      { id: 'fr_g', type: 'overload_power', tag: 'FR1', label: 'أوفرلود حراري', x: 180, y: 470, rotation: 0, props: { tripCurrent: 15 } },
      { id: 'gbx1', type: 'mechanical_gearbox', tag: 'GBX1', label: 'تجميع ميكانزم صندوق التروس 7.5:1', x: 200, y: 650, rotation: 0, props: { ratedPowerKw: 5.5, gearRatio: 7.5, loadFactor: 1 } },

      // Control Circuit
      { id: 'q_c', type: 'mcb_1p', tag: 'Q2', label: 'قاطع التحكم', x: 410, y: 210, rotation: 0, props: { initialOn: true } },
      { id: 'sa_g', type: 'selector_switch', tag: 'SA1', label: 'تشغيل الميكانزم', x: 410, y: 340, rotation: 0, props: { initialPos: 1 } },
      { id: 'km_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف تشغيل KM1', x: 410, y: 470, rotation: 0, props: { coilVoltage: '220V AC' } },
      { id: 'hl_g', type: 'pilot_lamp', tag: 'HL1', label: 'بيان دوران صندوق التروس', x: 560, y: 470, rotation: 0, props: { lampColor: 'green' } },
    ],
    wires: [
      // 3-Phase Power Wiring
      { id: 'w1', fromComponentId: 'sup_g', fromTerminalId: 'L1', toComponentId: 'q_g', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 100, y: 145 }, { x: 140, y: 145 }] },
      { id: 'w2', fromComponentId: 'sup_g', fromTerminalId: 'L2', toComponentId: 'q_g', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 140, y: 135 }, { x: 180, y: 135 }] },
      { id: 'w3', fromComponentId: 'sup_g', fromTerminalId: 'L3', toComponentId: 'q_g', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 180, y: 125 }, { x: 220, y: 125 }] },

      { id: 'w4', fromComponentId: 'q_g', fromTerminalId: '2', toComponentId: 'km_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'q_g', fromTerminalId: '4', toComponentId: 'km_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'q_g', fromTerminalId: '6', toComponentId: 'km_p', toTerminalId: '5', wireType: 'L3' },

      { id: 'w7', fromComponentId: 'km_p', fromTerminalId: '2', toComponentId: 'fr_g', toTerminalId: '1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'km_p', fromTerminalId: '4', toComponentId: 'fr_g', toTerminalId: '3', wireType: 'L2' },
      { id: 'w9', fromComponentId: 'km_p', fromTerminalId: '6', toComponentId: 'fr_g', toTerminalId: '5', wireType: 'L3' },

      { id: 'w10', fromComponentId: 'fr_g', fromTerminalId: '2', toComponentId: 'gbx1', toTerminalId: 'U', wireType: 'L1', waypoints: [{ x: 140, y: 545 }, { x: 150, y: 545 }] },
      { id: 'w11', fromComponentId: 'fr_g', fromTerminalId: '4', toComponentId: 'gbx1', toTerminalId: 'V', wireType: 'L2', waypoints: [{ x: 180, y: 550 }, { x: 200, y: 550 }] },
      { id: 'w12', fromComponentId: 'fr_g', fromTerminalId: '6', toComponentId: 'gbx1', toTerminalId: 'W', wireType: 'L3', waypoints: [{ x: 220, y: 545 }, { x: 250, y: 545 }] },

      // 220V Control Wiring
      { id: 'w13', fromComponentId: 'sup_g', fromTerminalId: 'L1', toComponentId: 'q_c', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 100, y: 145 }, { x: 410, y: 145 }] },
      { id: 'w14', fromComponentId: 'q_c', fromTerminalId: '2', toComponentId: 'sa_g', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w15', fromComponentId: 'sa_g', fromTerminalId: 'P1', toComponentId: 'km_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 390, y: 405 }, { x: 410, y: 405 }] },
      { id: 'w16', fromComponentId: 'sa_g', fromTerminalId: 'P1', toComponentId: 'hl_g', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 390, y: 405 }, { x: 560, y: 405 }] },
      { id: 'w17', fromComponentId: 'sup_g', fromTerminalId: 'N', toComponentId: 'km_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 220, y: 115 }, { x: 320, y: 115 }, { x: 320, y: 530 }, { x: 410, y: 530 }] },
      { id: 'w18', fromComponentId: 'km_c', fromTerminalId: 'A2', toComponentId: 'hl_g', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 410, y: 530 }, { x: 560, y: 530 }] },
    ],
  },

  // === 20. VFD INVERTER + AC LINE CHOKE + 3-PHASE MOTOR ===
  {
    id: 'vfd_3ph_motor_control',
    titleAr: 'التحكم في محرك ثلاثي الطور عبر الإنفرتر (VFD) وملف خانق',
    subtitleAr: 'مصدر 380V + قاطع 3P + ملف حثي (Line Choke) + إنفرتر VFD + محرك 3 فاز + مفتاح FWD/REV',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'دائرة تشغيل والتحكم بسرعة واتجاه محرك ثلاثي الطور باستخدام الإنفرتر الصناعي (VFD) مع ملف حثي L1 لتنعيم التيار وتقليل التوافقيات. استخدم مفتاح الاختيار SA1 للتبديل بين الدوران الأمامي (FWD) والعكسي (REV) والإيقاف، أو عدّل التردد (Hz) من خصائص الإنفرتر.',
    components: [
      { id: 'sup_v', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 3Ph', x: 220, y: 80, rotation: 0, props: {} },
      { id: 'q_v', type: 'mcb_3p', tag: 'Q1', label: 'قاطع رئيسي 3P', x: 180, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 25 } },
      { id: 'l_choke', type: 'inductor_coil', tag: 'L1', label: 'ملف خانق للتيار (10mH)', x: 140, y: 310, rotation: 0, props: { inductanceMh: 10 } },
      { id: 'vfd1', type: 'vfd_inverter', tag: 'VFD1', label: 'إنفرتر مغير سرعة 4kW', x: 180, y: 450, rotation: 0, props: { ratedPowerKw: 4, vfdFreqHz: 50, accelSec: 2.5, decelSec: 2.5, vfdInputPhase: '3ph' } },
      { id: 'm_vfd', type: 'motor_3ph', tag: 'M1', label: 'محرك ثلاثي الطور', x: 180, y: 630, rotation: 0, props: { ratedPowerKw: 4, loadFactor: 1 } },
      { id: 'q_ctl', type: 'mcb_1p', tag: 'Q2', label: 'قاطع أوامر التحكم', x: 460, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'sa_vfd', type: 'selector_switch', tag: 'SA1', label: 'أمر دوران (1:FWD / 2:REV)', x: 460, y: 340, rotation: 0, props: { initialPos: 1 } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup_v', fromTerminalId: 'L1', toComponentId: 'q_v', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup_v', fromTerminalId: 'L2', toComponentId: 'q_v', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup_v', fromTerminalId: 'L3', toComponentId: 'q_v', toTerminalId: '5', wireType: 'L3' },
      { id: 'w4', fromComponentId: 'q_v', fromTerminalId: '2', toComponentId: 'l_choke', toTerminalId: '1', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'l_choke', fromTerminalId: '2', toComponentId: 'vfd1', toTerminalId: 'L1', wireType: 'L1' },
      { id: 'w6', fromComponentId: 'q_v', fromTerminalId: '4', toComponentId: 'vfd1', toTerminalId: 'L2', wireType: 'L2' },
      { id: 'w7', fromComponentId: 'q_v', fromTerminalId: '6', toComponentId: 'vfd1', toTerminalId: 'L3', wireType: 'L3' },
      { id: 'w8', fromComponentId: 'vfd1', fromTerminalId: 'U', toComponentId: 'm_vfd', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w9', fromComponentId: 'vfd1', fromTerminalId: 'V', toComponentId: 'm_vfd', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w10', fromComponentId: 'vfd1', fromTerminalId: 'W', toComponentId: 'm_vfd', toTerminalId: 'W1', wireType: 'L3' },
      { id: 'w11', fromComponentId: 'sup_v', fromTerminalId: 'L1', toComponentId: 'q_ctl', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 140, y: 140 }, { x: 460, y: 140 }] },
      { id: 'w12', fromComponentId: 'q_ctl', fromTerminalId: '2', toComponentId: 'sa_vfd', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w13', fromComponentId: 'sa_vfd', fromTerminalId: 'P1', toComponentId: 'vfd1', toTerminalId: 'FWD', wireType: 'control', waypoints: [{ x: 440, y: 430 }, { x: 260, y: 430 }] },
      { id: 'w14', fromComponentId: 'sa_vfd', fromTerminalId: 'P2', toComponentId: 'vfd1', toTerminalId: 'REV', wireType: 'control', waypoints: [{ x: 480, y: 470 }, { x: 260, y: 470 }] },
    ],
  },

  // === 21. AC SERVO DRIVE & CLOSED-LOOP SERVO MOTOR ===
  {
    id: 'servo_drive_closed_loop',
    titleAr: 'نظام سيرفو صناعي بحلقة مغلقة (Servo Drive + Motor)',
    subtitleAr: 'تغذية 220V + درايف سيرفو + محرك سيرفو مع إنكودر (Encoder) + تفعيل SON وعكس اتجاه DIR',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'دائرة تشغيل محرك سيرفو متزامن بدقة عالية مع درايف السيرفو وخط تغذية راجع للإنكودر (ENC). القاطع Q2 يفعّل إشارة التمكين (SON) ومفتاح الاختيار SA1 يعكس اتجاه الدوران (DIR) مع إمكانية ضبط السرعة المطلوبة RPM من لوحة الخصائص.',
    components: [
      { id: 'sup_s', type: 'supply_1ph', tag: 'X1', label: 'مصدر 220V', x: 180, y: 80, rotation: 0, props: {} },
      { id: 'q_s1', type: 'mcb_1p', tag: 'Q1', label: 'قاطع قدرة السيرفو', x: 140, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'sd1', type: 'servo_drive', tag: 'SD1', label: 'درايف السيرفو 1.5kW', x: 200, y: 360, rotation: 0, props: { ratedPowerKw: 1.5, targetRpm: 1500, coilVoltage: '220V AC' } },
      { id: 'sm1', type: 'servo_motor', tag: 'SM1', label: 'محرك سيرفو + إنكودر', x: 200, y: 540, rotation: 0, props: { ratedPowerKw: 1.5, loadFactor: 1 } },
      { id: 'q_son', type: 'mcb_1p', tag: 'Q2', label: 'تمكين السيرفو (SON)', x: 440, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 6 } },
      { id: 'sa_dir', type: 'selector_switch', tag: 'SA1', label: 'عكس الاتجاه (DIR)', x: 440, y: 360, rotation: 0, props: { initialPos: 0 } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup_s', fromTerminalId: 'L', toComponentId: 'q_s1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q_s1', fromTerminalId: '2', toComponentId: 'sd1', toTerminalId: 'L1', wireType: 'L1', waypoints: [{ x: 140, y: 260 }, { x: 160, y: 260 }] },
      { id: 'w3', fromComponentId: 'sup_s', fromTerminalId: 'N', toComponentId: 'sd1', toTerminalId: 'N', wireType: 'N', waypoints: [{ x: 180, y: 140 }, { x: 200, y: 140 }] },
      { id: 'w4', fromComponentId: 'sd1', fromTerminalId: 'U', toComponentId: 'sm1', toTerminalId: 'U', wireType: 'L1' },
      { id: 'w5', fromComponentId: 'sd1', fromTerminalId: 'V', toComponentId: 'sm1', toTerminalId: 'V', wireType: 'L2' },
      { id: 'w6', fromComponentId: 'sd1', fromTerminalId: 'W', toComponentId: 'sm1', toTerminalId: 'W', wireType: 'L3' },
      { id: 'w7', fromComponentId: 'sd1', fromTerminalId: 'ENC', toComponentId: 'sm1', toTerminalId: 'ENC', wireType: 'control' },
      { id: 'w8', fromComponentId: 'q_s1', fromTerminalId: '2', toComponentId: 'q_son', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 140, y: 260 }, { x: 340, y: 260 }, { x: 340, y: 140 }, { x: 440, y: 140 }] },
      { id: 'w9', fromComponentId: 'q_son', fromTerminalId: '2', toComponentId: 'sd1', toTerminalId: 'SON', wireType: 'control', waypoints: [{ x: 440, y: 280 }, { x: 320, y: 280 }, { x: 320, y: 340 }, { x: 280, y: 340 }] },
      { id: 'w10', fromComponentId: 'q_son', fromTerminalId: '2', toComponentId: 'sa_dir', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w11', fromComponentId: 'sa_dir', fromTerminalId: 'P1', toComponentId: 'sd1', toTerminalId: 'DIR', wireType: 'control', waypoints: [{ x: 420, y: 420 }, { x: 320, y: 420 }, { x: 320, y: 380 }, { x: 280, y: 380 }] },
    ],
  },

  // === 22. STEPPER DRIVER & STEP-BY-STEP MOTOR ===
  {
    id: 'stepper_driver_motion',
    titleAr: 'تشغيل محرك خطوي ستيب باي ستيب (Stepper Driver + NEMA)',
    subtitleAr: 'تغذية 24V DC + درايف مايكروستيب + محرك خطوي ثنائي القطب A+/A-/B+/B-',
    categoryAr: 'الميكاترونكس والتحكم المتقدم',
    descriptionAr:
      'دائرة قيادة محرك خطوي (Step-by-Step) ثنائي القطب بزاوية خطوة 1.8 درجة وتقسيم Microstepping. مفتاح SA1 يرسل إشارة النبضات (PUL+) للتشغيل والإيقاف، ومفتاح SA2 يغير اتجاه الخطوات (DIR+) مع عدّاد مباشر للخطوات والزاوية.',
    components: [
      { id: 'ps_st', type: 'supply_dc24', tag: 'G1', label: 'تغذية 24V DC', x: 180, y: 80, rotation: 0, props: {} },
      { id: 'sa_pul', type: 'selector_switch', tag: 'SA1', label: 'نبضات التشغيل (PUL)', x: 340, y: 180, rotation: 0, props: { initialPos: 1 } },
      { id: 'sa_sdir', type: 'selector_switch', tag: 'SA2', label: 'اتجاه الدوران (DIR)', x: 500, y: 180, rotation: 0, props: { initialPos: 0 } },
      { id: 'stpd1', type: 'stepper_driver', tag: 'STPD1', label: 'درايف خطوي (1/8 Step)', x: 220, y: 340, rotation: 0, props: { microsteps: 8, pulseFreqHz: 1600, ratedAmps: 3.5 } },
      { id: 'stp1', type: 'stepper_motor', tag: 'STP1', label: 'محرك خطوي NEMA 23', x: 220, y: 520, rotation: 0, props: { stepAngleDeg: 1.8, ratedAmps: 3.5, loadFactor: 1 } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'ps_st', fromTerminalId: 'P24', toComponentId: 'stpd1', toTerminalId: 'V+', wireType: 'control' },
      { id: 'w2', fromComponentId: 'ps_st', fromTerminalId: 'N24', toComponentId: 'stpd1', toTerminalId: 'GND', wireType: 'N' },
      { id: 'w3', fromComponentId: 'ps_st', fromTerminalId: 'P24', toComponentId: 'sa_pul', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 160, y: 130 }, { x: 340, y: 130 }] },
      { id: 'w4', fromComponentId: 'ps_st', fromTerminalId: 'P24', toComponentId: 'sa_sdir', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 340, y: 130 }, { x: 500, y: 130 }] },
      { id: 'w5', fromComponentId: 'sa_pul', fromTerminalId: 'P1', toComponentId: 'stpd1', toTerminalId: 'PUL+', wireType: 'control', waypoints: [{ x: 320, y: 240 }, { x: 240, y: 240 }] },
      { id: 'w6', fromComponentId: 'sa_sdir', fromTerminalId: 'P1', toComponentId: 'stpd1', toTerminalId: 'DIR+', wireType: 'control', waypoints: [{ x: 480, y: 250 }, { x: 280, y: 250 }] },
      { id: 'w7', fromComponentId: 'stpd1', fromTerminalId: 'A+', toComponentId: 'stp1', toTerminalId: 'A+', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'stpd1', fromTerminalId: 'A-', toComponentId: 'stp1', toTerminalId: 'A-', wireType: 'N' },
      { id: 'w9', fromComponentId: 'stpd1', fromTerminalId: 'B+', toComponentId: 'stp1', toTerminalId: 'B+', wireType: 'L2' },
      { id: 'w10', fromComponentId: 'stpd1', fromTerminalId: 'B-', toComponentId: 'stp1', toTerminalId: 'B-', wireType: 'L3' },
    ],
  },

  // === 23. SINGLE-PHASE MOTOR / COMPRESSOR WITH RUN & START CAPACITORS (C-R-S) ===
  {
    id: 'single_phase_run_start_cap',
    titleAr: 'دائرة توصيل مكثف التشغيل والبدء للمحرك أحادي الطور (C-R-S)',
    subtitleAr: 'أطراف C (مشترك) و R (تشغيل) و S (بدء) + مكثف تشغيل دائم 35µF + مكثف بدء 120µF بالتوازي',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'الدائرة العملية القياسية لتوصيل المكثفات مع المحرك/الضاغط أحادي الطور ذي الأطراف الثلاثة (C-R-S): يتصل الخط الحار بالمشترك C، والبارد بطرف التشغيل R، ويرتبط مكثف التشغيل الدائم CR1 بين R و S، مع مكثف الإقلاع CS1 بالتوازي عبر مفتاح البدء اللحظي SB_START لرفع عزم الإقلاع.',
    components: [
      { id: 'sup_1p', type: 'supply_1ph', tag: 'X1', label: 'مصدر 220V', x: 160, y: 80, rotation: 0, props: {} },
      { id: 'q_1p', type: 'mcb_1p', tag: 'Q1', label: 'قاطع رئيسي 16A', x: 120, y: 200, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'sa_1p', type: 'selector_switch', tag: 'SA1', label: 'مفتاح التشغيل', x: 120, y: 320, rotation: 0, props: { initialPos: 1 } },
      { id: 'comp_1p', type: 'compressor_1ph', tag: 'M1', label: 'محرك / ضاغط أحادي الطور (C-R-S)', x: 240, y: 500, rotation: 0, props: { ratedPowerKw: 1.5, loadFactor: 1 } },
      { id: 'cap_run', type: 'run_capacitor', tag: 'CR1', label: 'مكثف تشغيل دائم (35µF)', x: 420, y: 560, rotation: 0, props: { capacitanceUf: 35 } },
      { id: 'sb_cap', type: 'pushbutton_no', tag: 'SB1', label: 'مفتاح إقلاع (طرد مركزي)', x: 560, y: 400, rotation: 0, props: {} },
      { id: 'cap_start', type: 'start_capacitor', tag: 'CS1', label: 'مكثف بدء لحظي (120µF)', x: 580, y: 560, rotation: 0, props: { capacitanceUf: 120 } },
    ],
    wires: [
      { id: 'w1', fromComponentId: 'sup_1p', fromTerminalId: 'L', toComponentId: 'q_1p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'q_1p', fromTerminalId: '2', toComponentId: 'sa_1p', toTerminalId: 'COM', wireType: 'L1' },
      { id: 'w3', fromComponentId: 'sa_1p', fromTerminalId: 'P1', toComponentId: 'comp_1p', toTerminalId: 'C', wireType: 'L1', waypoints: [{ x: 100, y: 400 }, { x: 200, y: 400 }] },
      { id: 'w4', fromComponentId: 'sup_1p', fromTerminalId: 'N', toComponentId: 'comp_1p', toTerminalId: 'R', wireType: 'N', waypoints: [{ x: 160, y: 150 }, { x: 240, y: 150 }] },
      { id: 'w5', fromComponentId: 'comp_1p', fromTerminalId: 'R', toComponentId: 'cap_run', toTerminalId: '1', wireType: 'N', waypoints: [{ x: 240, y: 430 }, { x: 400, y: 430 }] },
      { id: 'w6', fromComponentId: 'comp_1p', fromTerminalId: 'S', toComponentId: 'cap_run', toTerminalId: '2', wireType: 'control', waypoints: [{ x: 280, y: 450 }, { x: 440, y: 450 }] },
      { id: 'w7', fromComponentId: 'comp_1p', fromTerminalId: 'R', toComponentId: 'sb_cap', toTerminalId: '3', wireType: 'N', waypoints: [{ x: 240, y: 340 }, { x: 560, y: 340 }] },
      { id: 'w8', fromComponentId: 'sb_cap', fromTerminalId: '4', toComponentId: 'cap_start', toTerminalId: '1', wireType: 'control' },
      { id: 'w9', fromComponentId: 'comp_1p', fromTerminalId: 'S', toComponentId: 'cap_start', toTerminalId: '2', wireType: 'control', waypoints: [{ x: 280, y: 450 }, { x: 600, y: 450 }] },
    ],
  },

  // === 24. ALAMAN FIRE FIGHTING PUMP SET (55kW STAR-DELTA MAIN + JOCKEY + 24V DC DIESEL + HYDRAULIC FIRE HOSES) ===
  {
    id: 'fire_fighting_alaman_55kw',
    titleAr: 'منظومة مضخات إطفاء الحرائق Alaman 55kW (كهربائية + جوكي + ديزل + خراطيم الماء)',
    subtitleAr: 'مصدر -> قاطع عمومي Q0 -> قواطع فرعية · ستار-دلتا مبسطة · خزان ومضخات وعداد ضغط وخراطيم إطفاء تفاعلية',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'منظومة إطفاء الحرائق المتكاملة (وفق NFPA-20 ولوحة Alaman 55kW): يغذي المصدر القاطع العمومي Q0 أولاً ثم يتفرع إلى القواطع الفرعية (الرئيسية Q1، الجوكي Q2، والتحكم Q3). توصيل نجمة-مثلث منظم من الأعلى للأسفل (KM1 الرئيسي وKM3 المثلث Δ بجانبه، وKM2 النجمة Y أسفل المحرك M1). انقر على خراطيم الحريق HOSE1 / HOSE2 أثناء المحاكاة لفتح الماء ومشاهدة هبوط الضغط على ساعة PG1 وتشغيل الجوكي ثم الرئيسية ثم الديزل 24V تلقائياً.',
    components: [
      // === POWER SOURCE -> MASTER BREAKER Q0 -> SUB-BREAKERS ===
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 50Hz', x: 360, y: 70, rotation: 0, props: {} },
      { id: 'q0', type: 'mcb_3p', tag: 'Q0', label: 'القاطع العمومي للوحة MCCB 250A', x: 320, y: 185, rotation: 0, props: { initialOn: true, tripCurrent: 250 } },

      // Main Electric Fire Pump 55kW Star-Delta (Q1 -> KM1 Main || KM3 Delta -> FR1 -> M1 -> KM2 Star)
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع مضخة الحريق 160A', x: 240, y: 330, rotation: 0, props: { initialOn: true, tripCurrent: 160 } },
      { id: 'km1_p', type: 'contactor_poles', tag: 'KM1', label: 'كونتاكتور الرئيسي (Line)', x: 160, y: 450, rotation: 0, props: {} },
      { id: 'km3_p', type: 'contactor_poles', tag: 'KM3', label: 'كونتاكتور المثلث (Δ Delta)', x: 340, y: 450, rotation: 0, props: {} },
      { id: 'fr1_p', type: 'overload_power', tag: 'FR1', label: 'أوفرلود الحريق (120A)', x: 160, y: 550, rotation: 0, props: { tripCurrent: 120 } },
      { id: 'm1', type: 'motor_3ph_sd', tag: 'M1', label: 'مضخة الحريق 55kW (750 GPM · 8 Bar)', x: 160, y: 670, rotation: 0, props: { ratedPowerKw: 55, loadFactor: 1 } },
      { id: 'km2_p', type: 'contactor_poles', tag: 'KM2', label: 'كونتاكتور النجمة (Y Star)', x: 160, y: 820, rotation: 0, props: {} },

      // Jockey Pump Power Branch (Q2)
      { id: 'q2', type: 'mcb_3p', tag: 'Q2', label: 'قاطع مضخة الجوكي 16A', x: 560, y: 330, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'km4_p', type: 'contactor_poles', tag: 'KM4', label: 'كونتاكتور الجوكي (CJX2 0910)', x: 560, y: 450, rotation: 0, props: {} },
      { id: 'fr2_p', type: 'overload_power', tag: 'FR2', label: 'أوفرلود الجوكي (9A)', x: 560, y: 550, rotation: 0, props: { tripCurrent: 9 } },
      { id: 'm2', type: 'motor_3ph', tag: 'M2', label: 'مضخة الجوكي 3kW (8.1 Bar)', x: 560, y: 670, rotation: 0, props: { ratedPowerKw: 3, loadFactor: 1 } },

      // Diesel Fire Pump + 24V DC Battery & Fuel Tank
      { id: 'dc24', type: 'supply_dc24', tag: 'G1', label: 'بطاريات وشاحن الديزل 24V DC', x: 710, y: 310, rotation: 0, props: {} },
      { id: 'q4', type: 'mcb_1p', tag: 'Q4', label: 'قاطع بطارية الديزل 24V', x: 690, y: 420, rotation: 0, props: { initialOn: true, tripCurrent: 40 } },
      { id: 'km5_p', type: 'contactor_poles', tag: 'KM5', label: 'كونتاكتور / سلف الديزل 24V', x: 710, y: 530, rotation: 0, props: {} },
      { id: 'p_dsl', type: 'diesel_pump', tag: 'DSL1', label: 'محرك الديزل الاحتياطي 55kW', x: 710, y: 660, rotation: 0, props: {} },
      { id: 'tank1', type: 'fuel_tank', tag: 'TANK1', label: 'خزان وقود الديزل', x: 710, y: 800, rotation: 0, props: {} },

      // === CONTROL & PROTECTION SECTION (220V AC FED AFTER Q0) ===
      { id: 'q3', type: 'mcb_1p', tag: 'Q3', label: 'قاطع التحكم 10A', x: 860, y: 185, rotation: 0, props: { initialOn: true, tripCurrent: 10 } },
      { id: 'es1', type: 'estop_nc', tag: 'ES1', label: 'طوارئ اللوحة', x: 860, y: 290, rotation: 0, props: {} },
      { id: 'fr1_nc', type: 'overload_nc', tag: 'FR1', label: 'حماية أوفرلود الحريق (95-96)', x: 860, y: 390, rotation: 0, props: {} },
      { id: 'ka2', type: 'relay_coil', tag: 'KA2', label: 'ريلاي مراقبة الكهرباء العمومية', x: 860, y: 500, rotation: 0, props: {} },

      // Main Electric Pump Manual / Auto Control + Hydraulic-Coupled PS1 (6.5 Bar) + Relay KA1
      { id: 'sa1', type: 'selector_switch', tag: 'SA1', label: 'مفتاح الحريق (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1020, y: 280, rotation: 0, props: { initialPos: 2 } },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل يدوي (Manual Start)', x: 940, y: 470, rotation: 0, props: {} },
      { id: 'km1_no_m', type: 'aux_no', tag: 'KM1', label: 'تثبيت يدوي', x: 1010, y: 470, rotation: 0, props: {} },
      { id: 'ps1', type: 'pressure_switch', tag: 'PS1', label: 'مفتاح ضغط الحريق (6.5 Bar)', x: 1140, y: 370, rotation: 0, props: { setPressureBar: 6.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'ka1', type: 'relay_coil', tag: 'KA1', label: 'ريلاي البدء التلقائي', x: 1230, y: 470, rotation: 0, props: {} },
      { id: 'ka1_no', type: 'aux_no', tag: 'KA1', label: 'أمر أوتوماتيك', x: 1090, y: 470, rotation: 0, props: {} },
      { id: 'km1_no_a', type: 'aux_no', tag: 'KM1', label: 'تثبيت أوتو', x: 1160, y: 470, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف يدوي (Manual Stop)', x: 1020, y: 580, rotation: 0, props: {} },

      // Star-Delta & GIC Timer Coils for Main Pump
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ملف الرئيسي', x: 980, y: 750, rotation: 0, props: {} },
      { id: 'kt1', type: 'timer_on', tag: 'KT1', label: 'تايمر نجمة-مثلث (4ث)', x: 1080, y: 750, rotation: 0, props: { delaySeconds: 4 } },
      { id: 'kt2', type: 'timer_on', tag: 'KT2', label: 'تايمر زمن التشغيل (10ث)', x: 1180, y: 750, rotation: 0, props: { delaySeconds: 10 } },
      { id: 'hl1', type: 'pilot_lamp', tag: 'HL1', label: 'تشغيل الكهربائية 55kW', x: 1180, y: 630, rotation: 0, props: { lampColor: 'green' } },

      // Star Branch (KT1 NC -> KM3 NC -> KM2)
      { id: 'kt1_nc', type: 'timer_nc', tag: 'KT1', label: 'نهاية نجمة', x: 1280, y: 580, rotation: 0, props: {} },
      { id: 'km3_nc', type: 'aux_nc', tag: 'KM3', label: 'إنترلوك Δ', x: 1280, y: 665, rotation: 0, props: {} },
      { id: 'km2_c', type: 'contactor_coil', tag: 'KM2', label: 'ملف نجمة Y', x: 1280, y: 750, rotation: 0, props: {} },

      // Delta Branch (KT1 NO -> KM2 NC -> KM3)
      { id: 'kt1_no', type: 'timer_no', tag: 'KT1', label: 'بدء مثلث', x: 1380, y: 580, rotation: 0, props: {} },
      { id: 'km2_nc', type: 'aux_nc', tag: 'KM2', label: 'إنترلوك Y', x: 1380, y: 665, rotation: 0, props: {} },
      { id: 'km3_c', type: 'contactor_coil', tag: 'KM3', label: 'ملف مثلث Δ', x: 1380, y: 750, rotation: 0, props: {} },

      // === JOCKEY PUMP CONTROL (FR2 NC -> KM1_NC INTERLOCK -> SA2 -> PS2 -> KT3 -> KM4) ===
      { id: 'fr2_nc', type: 'overload_nc', tag: 'FR2', label: 'أوفرلود الجوكي (95-96)', x: 1500, y: 260, rotation: 0, props: {} },
      { id: 'km1_nc_j', type: 'aux_nc', tag: 'KM1', label: 'فصل الجوكي عند عمل الرئيسية', x: 1500, y: 360, rotation: 0, props: {} },
      { id: 'sa2', type: 'selector_switch', tag: 'SA2', label: 'مفتاح الجوكي (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1500, y: 460, rotation: 0, props: { initialPos: 2 } },
      { id: 'ps2', type: 'pressure_switch', tag: 'PS2', label: 'مفتاح ضغط الجوكي (7.5 Bar)', x: 1600, y: 550, rotation: 0, props: { setPressureBar: 7.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'kt3', type: 'timer_off', tag: 'KT3', label: 'تايمر استقرار الجوكي (3ث)', x: 1600, y: 660, rotation: 0, props: { delaySeconds: 3 } },
      { id: 'kt3_no', type: 'timer_no', tag: 'KT3', label: 'تغذية الجوكي أوتو', x: 1500, y: 660, rotation: 0, props: {} },
      { id: 'km4_c', type: 'contactor_coil', tag: 'KM4', label: 'ملف الجوكي KM4', x: 1500, y: 750, rotation: 0, props: {} },
      { id: 'hl2', type: 'pilot_lamp', tag: 'HL2', label: 'تشغيل مضخة الجوكي', x: 1600, y: 750, rotation: 0, props: { lampColor: 'amber' } },

      // === DIESEL FIRE PUMP 24V DC CONTROL (SA3 + KA2_NC POWER-FAIL + PS3 5.5 BAR) ===
      { id: 'sa3', type: 'selector_switch', tag: 'SA3', label: 'مفتاح الديزل (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1740, y: 360, rotation: 0, props: { initialPos: 2 } },
      { id: 'ka2_nc', type: 'aux_nc', tag: 'KA2', label: 'انقطاع الكهرباء / عطل الحريق', x: 1700, y: 490, rotation: 0, props: {} },
      { id: 'ps3', type: 'pressure_switch', tag: 'PS3', label: 'مفتاح ضغط الديزل (5.5 Bar)', x: 1810, y: 490, rotation: 0, props: { setPressureBar: 5.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'km5_c', type: 'contactor_coil', tag: 'KM5', label: 'ملف تشغيل الديزل 24V', x: 1740, y: 660, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl5', type: 'pilot_lamp', tag: 'HL5', label: 'تشغيل مضخة الديزل', x: 1830, y: 660, rotation: 0, props: { lampColor: 'amber' } },

      // === FAULT & ALARM CIRCUIT ===
      { id: 'fr1_no', type: 'overload_no', tag: 'FR1', label: 'عطل الحريق (97-98)', x: 1940, y: 360, rotation: 0, props: {} },
      { id: 'fr2_no', type: 'overload_no', tag: 'FR2', label: 'عطل الجوكي (97-98)', x: 2040, y: 360, rotation: 0, props: {} },
      { id: 'hl3', type: 'pilot_lamp', tag: 'HL3', label: 'عطل / أوفرلود', x: 1940, y: 750, rotation: 0, props: { lampColor: 'red' } },
      { id: 'ha1', type: 'buzzer', tag: 'HA1', label: 'جرس إنذار الحريق', x: 2040, y: 750, rotation: 0, props: {} },

      // === FIRE WATER HYDRAULIC NETWORK & LIVE INTERACTIVE HOSES ===
      { id: 'wt1', type: 'water_tank', tag: 'WT1', label: 'خزان مياه الإطفاء الرئيسي', x: 240, y: 1210, rotation: 0, props: { initialPressureBar: 7.2 } },
      { id: 'wp1', type: 'water_pump', tag: 'P1', label: 'مضخة ماء رئيسية (M1)', x: 420, y: 1190, rotation: 0, props: { linkedMotorTag: 'M1', maxPressureBar: 8.6, flowLpm: 2800 } },
      { id: 'wp2', type: 'water_pump', tag: 'P2', label: 'مضخة ماء جوكي (M2)', x: 620, y: 1190, rotation: 0, props: { linkedMotorTag: 'M2', maxPressureBar: 8.1, flowLpm: 180 } },
      { id: 'wp3', type: 'water_pump', tag: 'P3', label: 'مضخة ماء ديزل (DSL1)', x: 820, y: 1190, rotation: 0, props: { linkedMotorTag: 'DSL1', maxPressureBar: 8.6, flowLpm: 2800 } },
      { id: 'cv1', type: 'check_valve', tag: 'CV1', label: 'بلف عدم رجوع P1', x: 465, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'cv2', type: 'check_valve', tag: 'CV2', label: 'بلف عدم رجوع P2', x: 665, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'cv3', type: 'check_valve', tag: 'CV3', label: 'بلف عدم رجوع P3', x: 865, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'pg1', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة ضغط شبكة الإطفاء', x: 1020, y: 920, rotation: 0, props: { maxPressureBar: 12 } },
      { id: 'hose1', type: 'fire_hose', tag: 'HOSE1', label: 'خرطوم إطفاء حريق 1 (انقر للفتح)', x: 1240, y: 1050, rotation: 0, props: { initialOn: false, flowLpm: 1500 } },
      { id: 'hose2', type: 'fire_hose', tag: 'HOSE2', label: 'خرطوم إطفاء حريق 2 (انقر للفتح)', x: 1520, y: 1050, rotation: 0, props: { initialOn: false, flowLpm: 1500 } },
    ],
    wires: [
      // Supply X1 -> Master MCCB Q0
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q0', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q0', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q0', toTerminalId: '5', wireType: 'L3' },

      // Master MCCB Q0 -> Sub-Breaker Q1 (Main Fire Pump)
      { id: 'w4', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 280, y: 250 }, { x: 200, y: 250 }] },
      { id: 'w5', fromComponentId: 'q0', fromTerminalId: '4', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 320, y: 258 }, { x: 240, y: 258 }] },
      { id: 'w6', fromComponentId: 'q0', fromTerminalId: '6', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 360, y: 266 }, { x: 280, y: 266 }] },

      // Master MCCB Q0 -> Sub-Breaker Q2 (Jockey Pump)
      { id: 'w7', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q2', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 280, y: 250 }, { x: 520, y: 250 }] },
      { id: 'w8', fromComponentId: 'q0', fromTerminalId: '4', toComponentId: 'q2', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 320, y: 258 }, { x: 560, y: 258 }] },
      { id: 'w9', fromComponentId: 'q0', fromTerminalId: '6', toComponentId: 'q2', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 360, y: 266 }, { x: 600, y: 266 }] },

      // Q1 -> KM1 (Main) -> FR1 -> M1 (U1, V1, W1)
      { id: 'w10', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km1_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 200, y: 390 }, { x: 120, y: 390 }] },
      { id: 'w11', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km1_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 240, y: 396 }, { x: 160, y: 396 }] },
      { id: 'w12', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km1_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 280, y: 402 }, { x: 200, y: 402 }] },
      { id: 'w13', fromComponentId: 'km1_p', fromTerminalId: '2', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w14', fromComponentId: 'km1_p', fromTerminalId: '4', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w15', fromComponentId: 'km1_p', fromTerminalId: '6', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w16', fromComponentId: 'fr1_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w17', fromComponentId: 'fr1_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w18', fromComponentId: 'fr1_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'W1', wireType: 'L3' },

      // Clean Top-to-Bottom Delta (Q1 -> KM3 -> M1 Bottom W2, U2, V2)
      { id: 'w19', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'km3_p', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 200, y: 390 }, { x: 300, y: 390 }] },
      { id: 'w20', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'km3_p', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 240, y: 396 }, { x: 340, y: 396 }] },
      { id: 'w21', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'km3_p', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 280, y: 402 }, { x: 380, y: 402 }] },
      { id: 'w22', fromComponentId: 'km3_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'W2', wireType: 'L1', waypoints: [{ x: 300, y: 730 }, { x: 120, y: 730 }] },
      { id: 'w23', fromComponentId: 'km3_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'U2', wireType: 'L2', waypoints: [{ x: 340, y: 738 }, { x: 160, y: 738 }] },
      { id: 'w24', fromComponentId: 'km3_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'V2', wireType: 'L3', waypoints: [{ x: 380, y: 746 }, { x: 200, y: 746 }] },

      // Clean Top-to-Bottom Star (M1 Bottom W2, U2, V2 -> KM2 -> Shorting Star Point 2-4-6)
      { id: 'w25', fromComponentId: 'm1', fromTerminalId: 'W2', toComponentId: 'km2_p', toTerminalId: '1', wireType: 'control' },
      { id: 'w26', fromComponentId: 'm1', fromTerminalId: 'U2', toComponentId: 'km2_p', toTerminalId: '3', wireType: 'control' },
      { id: 'w27', fromComponentId: 'm1', fromTerminalId: 'V2', toComponentId: 'km2_p', toTerminalId: '5', wireType: 'control' },
      { id: 'w28', fromComponentId: 'km2_p', fromTerminalId: '2', toComponentId: 'km2_p', toTerminalId: '4', wireType: 'N', waypoints: [{ x: 120, y: 870 }, { x: 160, y: 870 }] },
      { id: 'w29', fromComponentId: 'km2_p', fromTerminalId: '4', toComponentId: 'km2_p', toTerminalId: '6', wireType: 'N', waypoints: [{ x: 160, y: 870 }, { x: 200, y: 870 }] },

      // Jockey Pump Power Branch (Q2 -> KM4 -> FR2 -> M2)
      { id: 'w30', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'km4_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w31', fromComponentId: 'q2', fromTerminalId: '4', toComponentId: 'km4_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w32', fromComponentId: 'q2', fromTerminalId: '6', toComponentId: 'km4_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w33', fromComponentId: 'km4_p', fromTerminalId: '2', toComponentId: 'fr2_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w34', fromComponentId: 'km4_p', fromTerminalId: '4', toComponentId: 'fr2_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w35', fromComponentId: 'km4_p', fromTerminalId: '6', toComponentId: 'fr2_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w36', fromComponentId: 'fr2_p', fromTerminalId: '2', toComponentId: 'm2', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w37', fromComponentId: 'fr2_p', fromTerminalId: '4', toComponentId: 'm2', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w38', fromComponentId: 'fr2_p', fromTerminalId: '6', toComponentId: 'm2', toTerminalId: 'W1', wireType: 'L3' },

      // Diesel Fire Pump 24V DC Power & Fuel Line
      { id: 'w39', fromComponentId: 'dc24', fromTerminalId: 'P24', toComponentId: 'q4', toTerminalId: '1', wireType: 'control' },
      { id: 'w40', fromComponentId: 'q4', fromTerminalId: '2', toComponentId: 'km5_p', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 690, y: 475 }, { x: 670, y: 475 }] },
      { id: 'w41', fromComponentId: 'dc24', fromTerminalId: 'N24', toComponentId: 'km5_p', toTerminalId: '3', wireType: 'N', waypoints: [{ x: 730, y: 375 }, { x: 730, y: 475 }, { x: 710, y: 475 }] },
      { id: 'w42', fromComponentId: 'km5_p', fromTerminalId: '2', toComponentId: 'p_dsl', toTerminalId: 'U', wireType: 'control' },
      { id: 'w43', fromComponentId: 'km5_p', fromTerminalId: '4', toComponentId: 'p_dsl', toTerminalId: 'W', wireType: 'N', waypoints: [{ x: 710, y: 595 }, { x: 745, y: 595 }] },
      { id: 'w44', fromComponentId: 'tank1', fromTerminalId: 'SUPPLY', toComponentId: 'p_dsl', toTerminalId: 'IN_FUEL', wireType: 'hydraulic', waypoints: [{ x: 750, y: 865 }, { x: 785, y: 865 }, { x: 785, y: 725 }, { x: 665, y: 725 }] },

      // Control Supply Rail (Q0.2 -> Q3 -> ES1 -> FR1_NC -> KA2)
      { id: 'w45', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q3', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 280, y: 250 }, { x: 480, y: 250 }, { x: 480, y: 120 }, { x: 860, y: 120 }] },
      { id: 'w46', fromComponentId: 'q3', fromTerminalId: '2', toComponentId: 'es1', toTerminalId: '1', wireType: 'control' },
      { id: 'w47', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr1_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'w48', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'ka2', toTerminalId: 'A1', wireType: 'control' },

      // Main Electric Fire Pump Selector SA1 (Man / Off / Auto)
      { id: 'w49', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'sa1', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 860, y: 435 }, { x: 910, y: 435 }, { x: 910, y: 220 }, { x: 1020, y: 220 }] },
      { id: 'w50', fromComponentId: 'sa1', fromTerminalId: 'P1', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 1000, y: 350 }, { x: 940, y: 350 }] },
      { id: 'w51', fromComponentId: 'sa1', fromTerminalId: 'P1', toComponentId: 'km1_no_m', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1000, y: 350 }, { x: 1010, y: 350 }] },
      { id: 'w52', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 940, y: 525 }, { x: 1020, y: 525 }] },
      { id: 'w53', fromComponentId: 'km1_no_m', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1010, y: 525 }, { x: 1020, y: 525 }] },

      { id: 'w54', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'ps1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1040, y: 325 }, { x: 1120, y: 325 }] },
      { id: 'w55', fromComponentId: 'ps1', fromTerminalId: '2', toComponentId: 'ka1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1160, y: 350 }, { x: 1230, y: 350 }] },
      { id: 'w56', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'ka1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1040, y: 412 }, { x: 1090, y: 412 }] },
      { id: 'w57', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'km1_no_a', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1090, y: 412 }, { x: 1160, y: 412 }] },
      { id: 'w58', fromComponentId: 'ka1_no', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1090, y: 525 }, { x: 1020, y: 525 }] },
      { id: 'w59', fromComponentId: 'km1_no_a', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1160, y: 525 }, { x: 1020, y: 525 }] },

      // Main Fire Pump Star-Delta & GIC Timer Coils (from SB1.2)
      { id: 'w60', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1020, y: 635 }, { x: 980, y: 635 }] },
      { id: 'w61', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'kt1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1020, y: 635 }, { x: 1080, y: 635 }] },
      { id: 'w62', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'kt2', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1080, y: 635 }, { x: 1180, y: 635 }] },
      { id: 'w63', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'hl1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1080, y: 575 }, { x: 1180, y: 575 }] },

      // Star & Delta Interlocked Branches
      { id: 'w64', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'kt1_nc', toTerminalId: '55', wireType: 'control', waypoints: [{ x: 1080, y: 535 }, { x: 1280, y: 535 }] },
      { id: 'w65', fromComponentId: 'kt1_nc', fromTerminalId: '56', toComponentId: 'km3_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w66', fromComponentId: 'km3_nc', fromTerminalId: '22', toComponentId: 'km2_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w67', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'kt1_no', toTerminalId: '67', wireType: 'control', waypoints: [{ x: 1280, y: 535 }, { x: 1380, y: 535 }] },
      { id: 'w68', fromComponentId: 'kt1_no', fromTerminalId: '68', toComponentId: 'km2_nc', toTerminalId: '21', wireType: 'control' },
      { id: 'w69', fromComponentId: 'km2_nc', fromTerminalId: '22', toComponentId: 'km3_c', toTerminalId: 'A1', wireType: 'control' },

      // Jockey Pump Control Branch with KM1_NC Interlock (ES1.2 -> FR2_NC -> KM1_NC_J -> SA2 -> PS2 -> KT3 / KM4)
      { id: 'w70', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr2_nc', toTerminalId: '95', wireType: 'control', waypoints: [{ x: 860, y: 335 }, { x: 925, y: 335 }, { x: 925, y: 195 }, { x: 1500, y: 195 }] },
      { id: 'w71', fromComponentId: 'fr2_nc', fromTerminalId: '96', toComponentId: 'km1_nc_j', toTerminalId: '21', wireType: 'control' },
      { id: 'w72', fromComponentId: 'km1_nc_j', fromTerminalId: '22', toComponentId: 'sa2', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w73', fromComponentId: 'sa2', fromTerminalId: 'P2', toComponentId: 'ps2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1520, y: 505 }, { x: 1580, y: 505 }] },
      { id: 'w74', fromComponentId: 'ps2', fromTerminalId: '2', toComponentId: 'kt3', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1620, y: 595 }, { x: 1600, y: 595 }] },
      { id: 'w75', fromComponentId: 'sa2', fromTerminalId: 'P2', toComponentId: 'kt3_no', toTerminalId: '67', wireType: 'control', waypoints: [{ x: 1520, y: 555 }, { x: 1500, y: 555 }] },
      { id: 'w76', fromComponentId: 'kt3_no', fromTerminalId: '68', toComponentId: 'km4_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w77', fromComponentId: 'sa2', fromTerminalId: 'P1', toComponentId: 'km4_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1480, y: 525 }, { x: 1455, y: 525 }, { x: 1455, y: 705 }, { x: 1500, y: 705 }] },
      { id: 'w78', fromComponentId: 'km4_c', fromTerminalId: 'A1', toComponentId: 'hl2', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1500, y: 705 }, { x: 1600, y: 705 }] },

      // Diesel Fire Pump 24V DC Control (Q4.2 -> SA3 -> [P1 || P2 -> KA2_NC || PS3] -> KM5_C + HL5)
      { id: 'w79', fromComponentId: 'q4', fromTerminalId: '2', toComponentId: 'sa3', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 690, y: 475 }, { x: 800, y: 475 }, { x: 800, y: 80 }, { x: 1740, y: 80 }] },
      { id: 'w80', fromComponentId: 'sa3', fromTerminalId: 'P2', toComponentId: 'ka2_nc', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 1760, y: 425 }, { x: 1700, y: 425 }] },
      { id: 'w81', fromComponentId: 'sa3', fromTerminalId: 'P2', toComponentId: 'ps3', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1760, y: 425 }, { x: 1790, y: 425 }] },
      { id: 'w82', fromComponentId: 'ka2_nc', fromTerminalId: '22', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1700, y: 575 }, { x: 1740, y: 575 }] },
      { id: 'w83', fromComponentId: 'ps3', fromTerminalId: '2', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1830, y: 575 }, { x: 1740, y: 575 }] },
      { id: 'w84', fromComponentId: 'sa3', fromTerminalId: 'P1', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1720, y: 410 }, { x: 1665, y: 410 }, { x: 1665, y: 595 }, { x: 1740, y: 595 }] },
      { id: 'w85', fromComponentId: 'km5_c', fromTerminalId: 'A1', toComponentId: 'hl5', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1740, y: 595 }, { x: 1830, y: 595 }] },
      { id: 'w86', fromComponentId: 'dc24', fromTerminalId: 'N24', toComponentId: 'km5_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 730, y: 375 }, { x: 815, y: 375 }, { x: 815, y: 725 }, { x: 1740, y: 725 }] },
      { id: 'w87', fromComponentId: 'km5_c', fromTerminalId: 'A2', toComponentId: 'hl5', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1740, y: 725 }, { x: 1830, y: 725 }] },

      // Fault & Alarm Circuit (Overload NO 97-98 -> HL3 + Buzzer HA1)
      { id: 'w88', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr1_no', toTerminalId: '97', wireType: 'control', waypoints: [{ x: 1500, y: 195 }, { x: 1940, y: 195 }] },
      { id: 'w89', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr2_no', toTerminalId: '97', wireType: 'control', waypoints: [{ x: 1940, y: 195 }, { x: 2040, y: 195 }] },
      { id: 'w90', fromComponentId: 'fr1_no', fromTerminalId: '98', toComponentId: 'hl3', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w91', fromComponentId: 'fr2_no', fromTerminalId: '98', toComponentId: 'hl3', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 2040, y: 475 }, { x: 1940, y: 475 }] },
      { id: 'w92', fromComponentId: 'hl3', fromTerminalId: 'X1', toComponentId: 'ha1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1940, y: 680 }, { x: 2040, y: 680 }] },

      // Common 220V AC Neutral Bus (y = 895)
      { id: 'w93', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'ka2', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 400, y: 140 }, { x: 445, y: 140 }, { x: 445, y: 895 }, { x: 830, y: 895 }, { x: 830, y: 555 }, { x: 860, y: 555 }] },
      { id: 'w94', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 445, y: 895 }, { x: 980, y: 895 }] },
      { id: 'w95', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'ka1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 980, y: 895 }, { x: 905, y: 895 }, { x: 905, y: 530 }, { x: 1230, y: 530 }] },
      { id: 'w96', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'kt1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 980, y: 895 }, { x: 1080, y: 895 }] },
      { id: 'w97', fromComponentId: 'kt1', fromTerminalId: 'A2', toComponentId: 'kt2', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1080, y: 895 }, { x: 1180, y: 895 }] },
      { id: 'w98', fromComponentId: 'kt2', fromTerminalId: 'A2', toComponentId: 'hl1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1180, y: 895 }, { x: 1225, y: 895 }, { x: 1225, y: 685 }, { x: 1180, y: 685 }] },
      { id: 'w99', fromComponentId: 'kt2', fromTerminalId: 'A2', toComponentId: 'km2_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1180, y: 895 }, { x: 1280, y: 895 }] },
      { id: 'w100', fromComponentId: 'km2_c', fromTerminalId: 'A2', toComponentId: 'km3_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1280, y: 895 }, { x: 1380, y: 895 }] },
      { id: 'w101', fromComponentId: 'km3_c', fromTerminalId: 'A2', toComponentId: 'km4_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1380, y: 895 }, { x: 1500, y: 895 }] },
      { id: 'w102', fromComponentId: 'km4_c', fromTerminalId: 'A2', toComponentId: 'hl2', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1500, y: 895 }, { x: 1600, y: 895 }] },
      { id: 'w103', fromComponentId: 'hl2', fromTerminalId: 'X2', toComponentId: 'kt3', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1600, y: 895 }, { x: 1645, y: 895 }, { x: 1645, y: 710 }, { x: 1600, y: 710 }] },
      { id: 'w104', fromComponentId: 'hl2', fromTerminalId: 'X2', toComponentId: 'hl3', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1600, y: 895 }, { x: 1940, y: 895 }] },
      { id: 'w105', fromComponentId: 'hl3', fromTerminalId: 'X2', toComponentId: 'ha1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1940, y: 895 }, { x: 2040, y: 895 }] },

      // === FIRE WATER HYDRAULIC SUCTION & DISCHARGE HEADER ===
      // Water Tank WT1 -> Pumps P1, P2, P3 Suction Header (y = 1280)
      { id: 'w106', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 375, y: 1280 }] },
      { id: 'w107', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 575, y: 1280 }] },
      { id: 'w108', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp3', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 775, y: 1280 }] },

      // Pumps P1, P2, P3 -> Check Valves CV1, CV2, CV3 -> Pressurized Manifold (y = 990)
      { id: 'w109', fromComponentId: 'wp1', fromTerminalId: 'OUT', toComponentId: 'cv1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w110', fromComponentId: 'wp2', fromTerminalId: 'OUT', toComponentId: 'cv2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w111', fromComponentId: 'wp3', fromTerminalId: 'OUT', toComponentId: 'cv3', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w112', fromComponentId: 'cv1', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 465, y: 990 }, { x: 1020, y: 990 }] },
      { id: 'w113', fromComponentId: 'cv2', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 665, y: 990 }, { x: 1020, y: 990 }] },
      { id: 'w114', fromComponentId: 'cv3', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 865, y: 990 }, { x: 1020, y: 990 }] },

      // Pressurized Manifold -> Live Water Fire Hoses (HOSE1 & HOSE2)
      { id: 'w115', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'hose1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1140, y: 990 }, { x: 1140, y: 1050 }] },
      { id: 'w116', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'hose2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1420, y: 990 }, { x: 1420, y: 1050 }] },

      // Pressure Sensing Lines from Water Manifold to PS1, PS2, PS3
      { id: 'w117', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1435, y: 990 }, { x: 1435, y: 418 }, { x: 1140, y: 418 }] },
      { id: 'w118', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps2', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1655, y: 990 }, { x: 1655, y: 598 }, { x: 1600, y: 598 }] },
      { id: 'w119', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps3', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1855, y: 990 }, { x: 1855, y: 538 }, { x: 1810, y: 538 }] },
    ],
  },

  // === 25. ALAMAN FIRE FIGHTING PUMP SET WITH VFD INVERTERS (55kW VFD1 + JOCKEY VFD2 + 24V DC DIESEL + HYDRAULIC HOSES) ===
  {
    id: 'fire_fighting_alaman_vfd_55kw',
    titleAr: 'منظومة إطفاء الحرائق بالإنفرتر VFD 55kW (كهربائية + جوكي + ديزل + خراطيم الماء)',
    subtitleAr: 'مصدر -> قاطع عمومي Q0 -> قواطع فرعية · إنفرتر رئيسي VFD1 + جوكي VFD2 + ديزل 24V + خراطيم إطفاء تفاعلية',
    categoryAr: 'دوائر المحركات',
    descriptionAr:
      'النسخة المزوّدة بالإنفرترات لمنظومة إطفاء الحرائق: يغذي المصدر القاطع العمومي Q0 أولاً ثم يتفرع إلى قواطع الدوائر (Q1، Q2، Q3). يستبدل VFD1 دائرة نجمة-مثلث لإقلاع ناعم، وتقود VFD2 مضخة الجوكي، مع ربط كامل بخزان المياه WT1 والمضخات P1/P2/P3 ومقياس الضغط PG1 وخراطيم الإطفاء التفاعلية HOSE1 وHOSE2 ومضخة الديزل الاحتياطية.',
    components: [
      // === POWER SOURCE -> MASTER BREAKER Q0 -> SUB-BREAKERS ===
      { id: 'sup', type: 'supply_3ph', tag: 'X1', label: 'مصدر 380V 50Hz', x: 360, y: 70, rotation: 0, props: {} },
      { id: 'q0', type: 'mcb_3p', tag: 'Q0', label: 'القاطع العمومي للوحة MCCB 250A', x: 320, y: 185, rotation: 0, props: { initialOn: true, tripCurrent: 250 } },

      // Main Electric Fire Pump VFD1 (Q1 -> L1 Choke -> VFD1 -> FR1 -> M1)
      { id: 'q1', type: 'mcb_3p', tag: 'Q1', label: 'قاطع مضخة الحريق 160A', x: 200, y: 330, rotation: 0, props: { initialOn: true, tripCurrent: 160 } },
      { id: 'l_choke1', type: 'inductor_coil', tag: 'L1', label: 'ملف خانق للإنفرتر (10mH)', x: 160, y: 425, rotation: 0, props: { inductanceMh: 10 } },
      { id: 'vfd1', type: 'vfd_inverter', tag: 'VFD1', label: 'إنفرتر مضخة الحريق 55kW', x: 200, y: 535, rotation: 0, props: { ratedPowerKw: 55, vfdFreqHz: 50, accelSec: 3, decelSec: 3, vfdInputPhase: '3ph' } },
      { id: 'fr1_p', type: 'overload_power', tag: 'FR1', label: 'أوفرلود الحريق (120A)', x: 200, y: 655, rotation: 0, props: { tripCurrent: 120 } },
      { id: 'm1', type: 'motor_3ph', tag: 'M1', label: 'مضخة الحريق 55kW (750 GPM · 8 Bar)', x: 200, y: 770, rotation: 0, props: { ratedPowerKw: 55, loadFactor: 1 } },

      // Jockey Pump VFD2 Branch (Q2 -> VFD2 -> FR2 -> M2)
      { id: 'q2', type: 'mcb_3p', tag: 'Q2', label: 'قاطع الجوكي 16A', x: 480, y: 330, rotation: 0, props: { initialOn: true, tripCurrent: 16 } },
      { id: 'vfd2', type: 'vfd_inverter', tag: 'VFD2', label: 'إنفرتر مضخة الجوكي 3kW', x: 480, y: 535, rotation: 0, props: { ratedPowerKw: 3, vfdFreqHz: 50, accelSec: 2, decelSec: 2, vfdInputPhase: '3ph' } },
      { id: 'fr2_p', type: 'overload_power', tag: 'FR2', label: 'أوفرلود الجوكي (9A)', x: 480, y: 655, rotation: 0, props: { tripCurrent: 9 } },
      { id: 'm2', type: 'motor_3ph', tag: 'M2', label: 'مضخة الجوكي 3kW (8.1 Bar)', x: 480, y: 770, rotation: 0, props: { ratedPowerKw: 3, loadFactor: 1 } },

      // Diesel Fire Pump + 24V DC Battery & Fuel Tank
      { id: 'dc24', type: 'supply_dc24', tag: 'G1', label: 'بطاريات وشاحن الديزل 24V DC', x: 680, y: 310, rotation: 0, props: {} },
      { id: 'q4', type: 'mcb_1p', tag: 'Q4', label: 'قاطع بطارية الديزل 24V', x: 660, y: 420, rotation: 0, props: { initialOn: true, tripCurrent: 40 } },
      { id: 'km5_p', type: 'contactor_poles', tag: 'KM5', label: 'كونتاكتور / سلف الديزل 24V', x: 680, y: 530, rotation: 0, props: {} },
      { id: 'p_dsl', type: 'diesel_pump', tag: 'DSL1', label: 'محرك الديزل الاحتياطي 55kW', x: 680, y: 660, rotation: 0, props: {} },
      { id: 'tank1', type: 'fuel_tank', tag: 'TANK1', label: 'خزان وقود الديزل', x: 680, y: 800, rotation: 0, props: {} },

      // === CONTROL & PROTECTION SECTION (220V AC FED AFTER Q0) ===
      { id: 'q3', type: 'mcb_1p', tag: 'Q3', label: 'قاطع التحكم 10A', x: 880, y: 185, rotation: 0, props: { initialOn: true, tripCurrent: 10 } },
      { id: 'es1', type: 'estop_nc', tag: 'ES1', label: 'طوارئ اللوحة', x: 880, y: 290, rotation: 0, props: {} },
      { id: 'fr1_nc', type: 'overload_nc', tag: 'FR1', label: 'حماية أوفرلود الحريق (95-96)', x: 880, y: 390, rotation: 0, props: {} },
      { id: 'ka2', type: 'relay_coil', tag: 'KA2', label: 'ريلاي مراقبة الكهرباء العمومية', x: 880, y: 500, rotation: 0, props: {} },

      // Main Electric Pump VFD1 Control (SA1 + SB2/SB1 + PS1 + KA1 -> KM1 -> VFD1.FWD)
      { id: 'sa1', type: 'selector_switch', tag: 'SA1', label: 'مفتاح الحريق (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1040, y: 280, rotation: 0, props: { initialPos: 2 } },
      { id: 'sb2', type: 'pushbutton_no', tag: 'SB2', label: 'تشغيل يدوي (Manual Start)', x: 960, y: 470, rotation: 0, props: {} },
      { id: 'km1_no_m', type: 'aux_no', tag: 'KM1', label: 'تثبيت يدوي', x: 1030, y: 470, rotation: 0, props: {} },
      { id: 'ps1', type: 'pressure_switch', tag: 'PS1', label: 'مفتاح ضغط الحريق (6.5 Bar)', x: 1160, y: 370, rotation: 0, props: { setPressureBar: 6.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'ka1', type: 'relay_coil', tag: 'KA1', label: 'ريلاي البدء التلقائي', x: 1250, y: 470, rotation: 0, props: {} },
      { id: 'ka1_no', type: 'aux_no', tag: 'KA1', label: 'أمر أوتوماتيك', x: 1110, y: 470, rotation: 0, props: {} },
      { id: 'km1_no_a', type: 'aux_no', tag: 'KM1', label: 'تثبيت أوتو', x: 1180, y: 470, rotation: 0, props: {} },
      { id: 'sb1', type: 'pushbutton_nc', tag: 'SB1', label: 'إيقاف يدوي (Manual Stop)', x: 1040, y: 580, rotation: 0, props: {} },
      { id: 'km1_c', type: 'contactor_coil', tag: 'KM1', label: 'ريلاي تشغيل VFD1 الرئيسي', x: 1040, y: 750, rotation: 0, props: {} },
      { id: 'hl1', type: 'pilot_lamp', tag: 'HL1', label: 'تشغيل إنفرتر الحريق VFD1', x: 1170, y: 750, rotation: 0, props: { lampColor: 'green' } },
      { id: 'km1_no_vfd', type: 'aux_no', tag: 'KM1', label: 'أمر FWD لإنفرتر الحريق VFD1', x: 1300, y: 620, rotation: 0, props: {} },

      // === JOCKEY PUMP VFD2 CONTROL ===
      { id: 'fr2_nc', type: 'overload_nc', tag: 'FR2', label: 'أوفرلود الجوكي (95-96)', x: 1500, y: 260, rotation: 0, props: {} },
      { id: 'km1_nc_j', type: 'aux_nc', tag: 'KM1', label: 'فصل الجوكي عند عمل الرئيسية', x: 1500, y: 360, rotation: 0, props: {} },
      { id: 'sa2', type: 'selector_switch', tag: 'SA2', label: 'مفتاح الجوكي (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1500, y: 460, rotation: 0, props: { initialPos: 2 } },
      { id: 'ps2', type: 'pressure_switch', tag: 'PS2', label: 'مفتاح ضغط الجوكي (7.5 Bar)', x: 1610, y: 550, rotation: 0, props: { setPressureBar: 7.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'kt3', type: 'timer_off', tag: 'KT3', label: 'تايمر استقرار الجوكي (3ث)', x: 1610, y: 660, rotation: 0, props: { delaySeconds: 3 } },
      { id: 'kt3_no', type: 'timer_no', tag: 'KT3', label: 'تغذية الجوكي أوتو', x: 1500, y: 660, rotation: 0, props: {} },
      { id: 'km4_c', type: 'contactor_coil', tag: 'KM4', label: 'ريلاي تشغيل VFD2 الجوكي', x: 1500, y: 750, rotation: 0, props: {} },
      { id: 'hl2', type: 'pilot_lamp', tag: 'HL2', label: 'تشغيل إنفرتر الجوكي VFD2', x: 1610, y: 750, rotation: 0, props: { lampColor: 'amber' } },
      { id: 'km4_no_vfd', type: 'aux_no', tag: 'KM4', label: 'أمر FWD لإنفرتر الجوكي VFD2', x: 1390, y: 620, rotation: 0, props: {} },

      // === DIESEL FIRE PUMP 24V DC CONTROL ===
      { id: 'sa3', type: 'selector_switch', tag: 'SA3', label: 'مفتاح الديزل (1 يدوي · 0 إيقاف · 2 أوتو)', x: 1760, y: 360, rotation: 0, props: { initialPos: 2 } },
      { id: 'ka2_nc', type: 'aux_nc', tag: 'KA2', label: 'انقطاع الكهرباء / عطل الحريق', x: 1720, y: 490, rotation: 0, props: {} },
      { id: 'ps3', type: 'pressure_switch', tag: 'PS3', label: 'مفتاح ضغط الديزل (5.5 Bar)', x: 1830, y: 490, rotation: 0, props: { setPressureBar: 5.5, switchMode: 'nc_high', initialPressureBar: 7.2 } },
      { id: 'km5_c', type: 'contactor_coil', tag: 'KM5', label: 'ملف تشغيل الديزل 24V', x: 1760, y: 660, rotation: 0, props: { coilVoltage: '24V DC' } },
      { id: 'hl5', type: 'pilot_lamp', tag: 'HL5', label: 'تشغيل مضخة الديزل', x: 1850, y: 660, rotation: 0, props: { lampColor: 'amber' } },

      // === FAULT & ALARM CIRCUIT ===
      { id: 'fr1_no', type: 'overload_no', tag: 'FR1', label: 'عطل الحريق (97-98)', x: 1960, y: 360, rotation: 0, props: {} },
      { id: 'fr2_no', type: 'overload_no', tag: 'FR2', label: 'عطل الجوكي (97-98)', x: 2060, y: 360, rotation: 0, props: {} },
      { id: 'hl3', type: 'pilot_lamp', tag: 'HL3', label: 'عطل / أوفرلود', x: 1960, y: 750, rotation: 0, props: { lampColor: 'red' } },
      { id: 'ha1', type: 'buzzer', tag: 'HA1', label: 'جرس إنذار الحريق', x: 2060, y: 750, rotation: 0, props: {} },

      // === FIRE WATER HYDRAULIC NETWORK & LIVE INTERACTIVE HOSES ===
      { id: 'wt1', type: 'water_tank', tag: 'WT1', label: 'خزان مياه الإطفاء الرئيسي', x: 240, y: 1210, rotation: 0, props: { initialPressureBar: 7.2 } },
      { id: 'wp1', type: 'water_pump', tag: 'P1', label: 'مضخة ماء رئيسية (M1)', x: 420, y: 1190, rotation: 0, props: { linkedMotorTag: 'M1', maxPressureBar: 8.6, flowLpm: 2800 } },
      { id: 'wp2', type: 'water_pump', tag: 'P2', label: 'مضخة ماء جوكي (M2)', x: 620, y: 1190, rotation: 0, props: { linkedMotorTag: 'M2', maxPressureBar: 8.1, flowLpm: 180 } },
      { id: 'wp3', type: 'water_pump', tag: 'P3', label: 'مضخة ماء ديزل (DSL1)', x: 820, y: 1190, rotation: 0, props: { linkedMotorTag: 'DSL1', maxPressureBar: 8.6, flowLpm: 2800 } },
      { id: 'cv1', type: 'check_valve', tag: 'CV1', label: 'بلف عدم رجوع P1', x: 465, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'cv2', type: 'check_valve', tag: 'CV2', label: 'بلف عدم رجوع P2', x: 665, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'cv3', type: 'check_valve', tag: 'CV3', label: 'بلف عدم رجوع P3', x: 865, y: 1070, rotation: 0, props: { crackingBar: 0.2 } },
      { id: 'pg1', type: 'pressure_gauge', tag: 'PG1', label: 'ساعة ضغط شبكة الإطفاء', x: 1020, y: 920, rotation: 0, props: { maxPressureBar: 12 } },
      { id: 'hose1', type: 'fire_hose', tag: 'HOSE1', label: 'خرطوم إطفاء حريق 1 (انقر للفتح)', x: 1240, y: 1050, rotation: 0, props: { initialOn: false, flowLpm: 1500 } },
      { id: 'hose2', type: 'fire_hose', tag: 'HOSE2', label: 'خرطوم إطفاء حريق 2 (انقر للفتح)', x: 1520, y: 1050, rotation: 0, props: { initialOn: false, flowLpm: 1500 } },
    ],
    wires: [
      // Supply X1 -> Master MCCB Q0
      { id: 'w1', fromComponentId: 'sup', fromTerminalId: 'L1', toComponentId: 'q0', toTerminalId: '1', wireType: 'L1' },
      { id: 'w2', fromComponentId: 'sup', fromTerminalId: 'L2', toComponentId: 'q0', toTerminalId: '3', wireType: 'L2' },
      { id: 'w3', fromComponentId: 'sup', fromTerminalId: 'L3', toComponentId: 'q0', toTerminalId: '5', wireType: 'L3' },

      // Master MCCB Q0 -> Sub-Breaker Q1 -> Choke L1 -> VFD1 -> FR1 -> M1
      { id: 'w4', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q1', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 280, y: 250 }, { x: 160, y: 250 }] },
      { id: 'w5', fromComponentId: 'q0', fromTerminalId: '4', toComponentId: 'q1', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 320, y: 258 }, { x: 200, y: 258 }] },
      { id: 'w6', fromComponentId: 'q0', fromTerminalId: '6', toComponentId: 'q1', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 360, y: 266 }, { x: 240, y: 266 }] },
      { id: 'w7', fromComponentId: 'q1', fromTerminalId: '2', toComponentId: 'l_choke1', toTerminalId: '1', wireType: 'L1' },
      { id: 'w8', fromComponentId: 'l_choke1', fromTerminalId: '2', toComponentId: 'vfd1', toTerminalId: 'L1', wireType: 'L1' },
      { id: 'w9', fromComponentId: 'q1', fromTerminalId: '4', toComponentId: 'vfd1', toTerminalId: 'L2', wireType: 'L2' },
      { id: 'w10', fromComponentId: 'q1', fromTerminalId: '6', toComponentId: 'vfd1', toTerminalId: 'L3', wireType: 'L3' },
      { id: 'w11', fromComponentId: 'vfd1', fromTerminalId: 'U', toComponentId: 'fr1_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w12', fromComponentId: 'vfd1', fromTerminalId: 'V', toComponentId: 'fr1_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w13', fromComponentId: 'vfd1', fromTerminalId: 'W', toComponentId: 'fr1_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w14', fromComponentId: 'fr1_p', fromTerminalId: '2', toComponentId: 'm1', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w15', fromComponentId: 'fr1_p', fromTerminalId: '4', toComponentId: 'm1', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w16', fromComponentId: 'fr1_p', fromTerminalId: '6', toComponentId: 'm1', toTerminalId: 'W1', wireType: 'L3' },

      // Master MCCB Q0 -> Sub-Breaker Q2 -> VFD2 -> FR2 -> M2
      { id: 'w17', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q2', toTerminalId: '1', wireType: 'L1', waypoints: [{ x: 280, y: 250 }, { x: 440, y: 250 }] },
      { id: 'w18', fromComponentId: 'q0', fromTerminalId: '4', toComponentId: 'q2', toTerminalId: '3', wireType: 'L2', waypoints: [{ x: 320, y: 258 }, { x: 480, y: 258 }] },
      { id: 'w19', fromComponentId: 'q0', fromTerminalId: '6', toComponentId: 'q2', toTerminalId: '5', wireType: 'L3', waypoints: [{ x: 360, y: 266 }, { x: 520, y: 266 }] },
      { id: 'w20', fromComponentId: 'q2', fromTerminalId: '2', toComponentId: 'vfd2', toTerminalId: 'L1', wireType: 'L1' },
      { id: 'w21', fromComponentId: 'q2', fromTerminalId: '4', toComponentId: 'vfd2', toTerminalId: 'L2', wireType: 'L2' },
      { id: 'w22', fromComponentId: 'q2', fromTerminalId: '6', toComponentId: 'vfd2', toTerminalId: 'L3', wireType: 'L3' },
      { id: 'w23', fromComponentId: 'vfd2', fromTerminalId: 'U', toComponentId: 'fr2_p', toTerminalId: '1', wireType: 'L1' },
      { id: 'w24', fromComponentId: 'vfd2', fromTerminalId: 'V', toComponentId: 'fr2_p', toTerminalId: '3', wireType: 'L2' },
      { id: 'w25', fromComponentId: 'vfd2', fromTerminalId: 'W', toComponentId: 'fr2_p', toTerminalId: '5', wireType: 'L3' },
      { id: 'w26', fromComponentId: 'fr2_p', fromTerminalId: '2', toComponentId: 'm2', toTerminalId: 'U1', wireType: 'L1' },
      { id: 'w27', fromComponentId: 'fr2_p', fromTerminalId: '4', toComponentId: 'm2', toTerminalId: 'V1', wireType: 'L2' },
      { id: 'w28', fromComponentId: 'fr2_p', fromTerminalId: '6', toComponentId: 'm2', toTerminalId: 'W1', wireType: 'L3' },

      // Diesel Fire Pump 24V DC Power & Fuel Line
      { id: 'w29', fromComponentId: 'dc24', fromTerminalId: 'P24', toComponentId: 'q4', toTerminalId: '1', wireType: 'control' },
      { id: 'w30', fromComponentId: 'q4', fromTerminalId: '2', toComponentId: 'km5_p', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 660, y: 475 }, { x: 640, y: 475 }] },
      { id: 'w31', fromComponentId: 'dc24', fromTerminalId: 'N24', toComponentId: 'km5_p', toTerminalId: '3', wireType: 'N', waypoints: [{ x: 700, y: 375 }, { x: 700, y: 475 }, { x: 680, y: 475 }] },
      { id: 'w32', fromComponentId: 'km5_p', fromTerminalId: '2', toComponentId: 'p_dsl', toTerminalId: 'U', wireType: 'control' },
      { id: 'w33', fromComponentId: 'km5_p', fromTerminalId: '4', toComponentId: 'p_dsl', toTerminalId: 'W', wireType: 'N', waypoints: [{ x: 680, y: 595 }, { x: 715, y: 595 }] },
      { id: 'w34', fromComponentId: 'tank1', fromTerminalId: 'SUPPLY', toComponentId: 'p_dsl', toTerminalId: 'IN_FUEL', wireType: 'hydraulic', waypoints: [{ x: 720, y: 865 }, { x: 755, y: 865 }, { x: 755, y: 725 }, { x: 635, y: 725 }] },

      // Control Supply Rail (Q0.2 -> Q3 -> ES1 -> FR1_NC -> KA2)
      { id: 'w35', fromComponentId: 'q0', fromTerminalId: '2', toComponentId: 'q3', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 280, y: 250 }, { x: 420, y: 250 }, { x: 420, y: 120 }, { x: 880, y: 120 }] },
      { id: 'w36', fromComponentId: 'q3', fromTerminalId: '2', toComponentId: 'es1', toTerminalId: '1', wireType: 'control' },
      { id: 'w37', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr1_nc', toTerminalId: '95', wireType: 'control' },
      { id: 'w38', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'ka2', toTerminalId: 'A1', wireType: 'control' },

      // Main Fire Pump Selector SA1 (Man / Off / Auto) -> KM1 -> VFD1.FWD
      { id: 'w39', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'sa1', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 880, y: 435 }, { x: 930, y: 435 }, { x: 930, y: 220 }, { x: 1040, y: 220 }] },
      { id: 'w40', fromComponentId: 'sa1', fromTerminalId: 'P1', toComponentId: 'sb2', toTerminalId: '3', wireType: 'control', waypoints: [{ x: 1020, y: 350 }, { x: 960, y: 350 }] },
      { id: 'w41', fromComponentId: 'sa1', fromTerminalId: 'P1', toComponentId: 'km1_no_m', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1020, y: 350 }, { x: 1030, y: 350 }] },
      { id: 'w42', fromComponentId: 'sb2', fromTerminalId: '4', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 960, y: 525 }, { x: 1040, y: 525 }] },
      { id: 'w43', fromComponentId: 'km1_no_m', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1030, y: 525 }, { x: 1040, y: 525 }] },

      { id: 'w44', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'ps1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1060, y: 325 }, { x: 1140, y: 325 }] },
      { id: 'w45', fromComponentId: 'ps1', fromTerminalId: '2', toComponentId: 'ka1', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1180, y: 350 }, { x: 1250, y: 350 }] },
      { id: 'w46', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'ka1_no', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1060, y: 412 }, { x: 1110, y: 412 }] },
      { id: 'w47', fromComponentId: 'sa1', fromTerminalId: 'P2', toComponentId: 'km1_no_a', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1110, y: 412 }, { x: 1180, y: 412 }] },
      { id: 'w48', fromComponentId: 'ka1_no', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1110, y: 525 }, { x: 1040, y: 525 }] },
      { id: 'w49', fromComponentId: 'km1_no_a', fromTerminalId: '14', toComponentId: 'sb1', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1180, y: 525 }, { x: 1040, y: 525 }] },

      { id: 'w50', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'km1_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w51', fromComponentId: 'sb1', fromTerminalId: '2', toComponentId: 'hl1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1040, y: 665 }, { x: 1170, y: 665 }] },
      { id: 'w52', fromComponentId: 'fr1_nc', fromTerminalId: '96', toComponentId: 'km1_no_vfd', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 930, y: 220 }, { x: 1300, y: 220 }] },
      { id: 'w53', fromComponentId: 'km1_no_vfd', fromTerminalId: '14', toComponentId: 'vfd1', toTerminalId: 'FWD', wireType: 'control', waypoints: [{ x: 1300, y: 720 }, { x: 320, y: 720 }, { x: 320, y: 515 }, { x: 280, y: 515 }] },

      // Jockey Pump VFD2 Control Branch with KM1_NC Interlock
      { id: 'w54', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr2_nc', toTerminalId: '95', wireType: 'control', waypoints: [{ x: 880, y: 335 }, { x: 945, y: 335 }, { x: 945, y: 195 }, { x: 1500, y: 195 }] },
      { id: 'w55', fromComponentId: 'fr2_nc', fromTerminalId: '96', toComponentId: 'km1_nc_j', toTerminalId: '21', wireType: 'control' },
      { id: 'w56', fromComponentId: 'km1_nc_j', fromTerminalId: '22', toComponentId: 'sa2', toTerminalId: 'COM', wireType: 'control' },
      { id: 'w57', fromComponentId: 'sa2', fromTerminalId: 'P2', toComponentId: 'ps2', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1520, y: 505 }, { x: 1590, y: 505 }] },
      { id: 'w58', fromComponentId: 'ps2', fromTerminalId: '2', toComponentId: 'kt3', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1630, y: 595 }, { x: 1610, y: 595 }] },
      { id: 'w59', fromComponentId: 'sa2', fromTerminalId: 'P2', toComponentId: 'kt3_no', toTerminalId: '67', wireType: 'control', waypoints: [{ x: 1520, y: 555 }, { x: 1500, y: 555 }] },
      { id: 'w60', fromComponentId: 'kt3_no', fromTerminalId: '68', toComponentId: 'km4_c', toTerminalId: 'A1', wireType: 'control' },
      { id: 'w61', fromComponentId: 'sa2', fromTerminalId: 'P1', toComponentId: 'km4_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1480, y: 525 }, { x: 1455, y: 525 }, { x: 1455, y: 705 }, { x: 1500, y: 705 }] },
      { id: 'w62', fromComponentId: 'km4_c', fromTerminalId: 'A1', toComponentId: 'hl2', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1500, y: 705 }, { x: 1610, y: 705 }] },
      { id: 'w63', fromComponentId: 'km1_nc_j', fromTerminalId: '22', toComponentId: 'km4_no_vfd', toTerminalId: '13', wireType: 'control', waypoints: [{ x: 1500, y: 405 }, { x: 1390, y: 405 }] },
      { id: 'w64', fromComponentId: 'km4_no_vfd', fromTerminalId: '14', toComponentId: 'vfd2', toTerminalId: 'FWD', wireType: 'control', waypoints: [{ x: 1390, y: 735 }, { x: 585, y: 735 }, { x: 585, y: 515 }, { x: 560, y: 515 }] },

      // Diesel Fire Pump 24V DC Control
      { id: 'w65', fromComponentId: 'q4', fromTerminalId: '2', toComponentId: 'sa3', toTerminalId: 'COM', wireType: 'control', waypoints: [{ x: 660, y: 475 }, { x: 780, y: 475 }, { x: 780, y: 80 }, { x: 1760, y: 80 }] },
      { id: 'w66', fromComponentId: 'sa3', fromTerminalId: 'P2', toComponentId: 'ka2_nc', toTerminalId: '21', wireType: 'control', waypoints: [{ x: 1780, y: 425 }, { x: 1720, y: 425 }] },
      { id: 'w67', fromComponentId: 'sa3', fromTerminalId: 'P2', toComponentId: 'ps3', toTerminalId: '1', wireType: 'control', waypoints: [{ x: 1780, y: 425 }, { x: 1810, y: 425 }] },
      { id: 'w68', fromComponentId: 'ka2_nc', fromTerminalId: '22', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1720, y: 575 }, { x: 1760, y: 575 }] },
      { id: 'w69', fromComponentId: 'ps3', fromTerminalId: '2', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1850, y: 575 }, { x: 1760, y: 575 }] },
      { id: 'w70', fromComponentId: 'sa3', fromTerminalId: 'P1', toComponentId: 'km5_c', toTerminalId: 'A1', wireType: 'control', waypoints: [{ x: 1740, y: 410 }, { x: 1685, y: 410 }, { x: 1685, y: 595 }, { x: 1760, y: 595 }] },
      { id: 'w71', fromComponentId: 'km5_c', fromTerminalId: 'A1', toComponentId: 'hl5', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1760, y: 595 }, { x: 1850, y: 595 }] },
      { id: 'w72', fromComponentId: 'dc24', fromTerminalId: 'N24', toComponentId: 'km5_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 700, y: 375 }, { x: 795, y: 375 }, { x: 795, y: 725 }, { x: 1760, y: 725 }] },
      { id: 'w73', fromComponentId: 'km5_c', fromTerminalId: 'A2', toComponentId: 'hl5', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1760, y: 725 }, { x: 1850, y: 725 }] },

      // Fault & Alarm Circuit
      { id: 'w74', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr1_no', toTerminalId: '97', wireType: 'control', waypoints: [{ x: 1500, y: 195 }, { x: 1960, y: 195 }] },
      { id: 'w75', fromComponentId: 'es1', fromTerminalId: '2', toComponentId: 'fr2_no', toTerminalId: '97', wireType: 'control', waypoints: [{ x: 1960, y: 195 }, { x: 2060, y: 195 }] },
      { id: 'w76', fromComponentId: 'fr1_no', fromTerminalId: '98', toComponentId: 'hl3', toTerminalId: 'X1', wireType: 'control' },
      { id: 'w77', fromComponentId: 'fr2_no', fromTerminalId: '98', toComponentId: 'hl3', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 2060, y: 475 }, { x: 1960, y: 475 }] },
      { id: 'w78', fromComponentId: 'hl3', fromTerminalId: 'X1', toComponentId: 'ha1', toTerminalId: 'X1', wireType: 'control', waypoints: [{ x: 1960, y: 680 }, { x: 2060, y: 680 }] },

      // Common 220V AC Neutral Bus (y = 895)
      { id: 'w79', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'ka2', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 400, y: 140 }, { x: 395, y: 140 }, { x: 395, y: 895 }, { x: 850, y: 895 }, { x: 850, y: 555 }, { x: 880, y: 555 }] },
      { id: 'w80', fromComponentId: 'sup', fromTerminalId: 'N', toComponentId: 'km1_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 395, y: 895 }, { x: 1040, y: 895 }] },
      { id: 'w81', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'ka1', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1040, y: 895 }, { x: 925, y: 895 }, { x: 925, y: 530 }, { x: 1250, y: 530 }] },
      { id: 'w82', fromComponentId: 'km1_c', fromTerminalId: 'A2', toComponentId: 'hl1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1040, y: 895 }, { x: 1170, y: 895 }] },
      { id: 'w83', fromComponentId: 'hl1', fromTerminalId: 'X2', toComponentId: 'km4_c', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1170, y: 895 }, { x: 1500, y: 895 }] },
      { id: 'w84', fromComponentId: 'km4_c', fromTerminalId: 'A2', toComponentId: 'hl2', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1500, y: 895 }, { x: 1610, y: 895 }] },
      { id: 'w85', fromComponentId: 'hl2', fromTerminalId: 'X2', toComponentId: 'kt3', toTerminalId: 'A2', wireType: 'N', waypoints: [{ x: 1610, y: 895 }, { x: 1655, y: 895 }, { x: 1655, y: 710 }, { x: 1610, y: 710 }] },
      { id: 'w86', fromComponentId: 'hl2', fromTerminalId: 'X2', toComponentId: 'hl3', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1610, y: 895 }, { x: 1960, y: 895 }] },
      { id: 'w87', fromComponentId: 'hl3', fromTerminalId: 'X2', toComponentId: 'ha1', toTerminalId: 'X2', wireType: 'N', waypoints: [{ x: 1960, y: 895 }, { x: 2060, y: 895 }] },

      // === FIRE WATER HYDRAULIC SUCTION & DISCHARGE HEADER ===
      { id: 'w88', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 375, y: 1280 }] },
      { id: 'w89', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 575, y: 1280 }] },
      { id: 'w90', fromComponentId: 'wt1', fromTerminalId: 'OUT', toComponentId: 'wp3', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 280, y: 1280 }, { x: 775, y: 1280 }] },

      { id: 'w91', fromComponentId: 'wp1', fromTerminalId: 'OUT', toComponentId: 'cv1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w92', fromComponentId: 'wp2', fromTerminalId: 'OUT', toComponentId: 'cv2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w93', fromComponentId: 'wp3', fromTerminalId: 'OUT', toComponentId: 'cv3', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7' },
      { id: 'w94', fromComponentId: 'cv1', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 465, y: 990 }, { x: 1020, y: 990 }] },
      { id: 'w95', fromComponentId: 'cv2', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 665, y: 990 }, { x: 1020, y: 990 }] },
      { id: 'w96', fromComponentId: 'cv3', fromTerminalId: 'OUT', toComponentId: 'pg1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 865, y: 990 }, { x: 1020, y: 990 }] },

      { id: 'w97', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'hose1', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1140, y: 990 }, { x: 1140, y: 1050 }] },
      { id: 'w98', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'hose2', toTerminalId: 'IN', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1420, y: 990 }, { x: 1420, y: 1050 }] },

      { id: 'w99', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps1', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1445, y: 990 }, { x: 1445, y: 418 }, { x: 1160, y: 418 }] },
      { id: 'w100', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps2', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1665, y: 990 }, { x: 1665, y: 598 }, { x: 1610, y: 598 }] },
      { id: 'w101', fromComponentId: 'pg1', fromTerminalId: 'P', toComponentId: 'ps3', toTerminalId: 'P', wireType: 'hydraulic', color: '#0284c7', waypoints: [{ x: 1020, y: 990 }, { x: 1875, y: 990 }, { x: 1875, y: 538 }, { x: 1830, y: 538 }] },
    ],
  },
];
