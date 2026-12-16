// Arm garments (sleeves, bracers, gloves): the clothes a look can wear — their ids, names and colours. The v2 bodies draw them
// (models/v2/wardrobe.js translates them into the body's own garments); the classic shapes were removed in 0.66.
export const ARMS = [
    { id: 'sleeves', label: 'Sleeves' },
    { id: 'bracers', label: 'Bracers', colors: { primary: '#5a3520', trim: '#d4a84a', sleeve: '#a3141f' } },
    { id: 'bare', label: 'Bare' },
    { id: 'gloves', label: 'Leather gloves', colors: { primary: '#4a3020', sleeve: '#6a5a4a' } },
    { id: 'gauntlets', label: 'Steel gauntlets', colors: { primary: '#a8acb4', sleeve: '#8a8e96' } },
    { id: 'plate_arms', label: 'Plate arms', colors: { primary: '#a9afb8', trim: '#c9a24a' } },
    { id: 'none', label: 'None' },
];
