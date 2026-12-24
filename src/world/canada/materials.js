// Shared by the offline asset converter and streaming renderer. The order
// of these four entries is also the record order in highline.bin.
export const scans=['boulder_01','rock_face_01','rock_face_02','dead_tree_trunk_02']
export const surfaces={
  roadStone:'asphalt_04_diff_2k', roadNormal:'asphalt_04_nor_gl_2k', roadArm:'asphalt_04_arm_1k',
  planks:'brown_planks_03_diff_1k', masonry:'granite_wall_diff_1k', cliff:'cliff_side_diff_2k',
  duffMap:'forrest_ground_01_diff_1k'
}
export const highlineMaps=[
  ...Object.keys(surfaces),
  ...scans.flatMap(id=>[id+'Color',id+'Normal',id+'Arm'])
].map(key=>key+'.webp')
