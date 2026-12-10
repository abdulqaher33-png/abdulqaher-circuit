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
];
