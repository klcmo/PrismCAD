/**
 * occt-wasm — OCCT compiled to WASM with clean TypeScript bindings.
 *
 * @example
 * ```ts
 * import { OcctKernel } from 'occt-wasm';
 *
 * const kernel = await OcctKernel.init();
 * const box = kernel.makeBox(10, 20, 30);
 * const mesh = kernel.tessellate(box);
 * console.log(`${mesh.triangleCount} triangles`);
 * kernel.release(box);
 * ```
 */
export { BooleanGlue, BooleanOp, JoinType, OcctError, OcctErrorCode, SweepContact, SweepLaw, SweepMode, TransitionMode, type AddChildOptions, type AddReferenceOptions, type AddShapeOptions, type AlignAnchor, type ApproximatePointsOptions, type BooleanOpOptions, type BoundingBox, type BoundingBoxOptions, type ChamferDistance, type Color3, type CurveData, type CurveKind, type CurvatureData, type EdgeData, type EvolutionData, type FillSurfaceBoundary, type FillSurfaceOptions, type FilletRadius, type GLTFExportOptions, type GLTFNameFormat, type IndexedAncestors, type InitOptions, type LabelInfo, type LabelOptions, type LabelTag, type LengthUnit, type Location, type Mesh, type MeshBatchData, type NeutralPlane, type NurbsCurveData, type NurbsSurfaceData, type NurbsSurfaceInput, type OcctModuleFactory, type OffsetFacesOptions, type ShapeQueryResult, type PointClassification, type ProjectionData, type Ray, type RayHit, type ShapeHandle, type ShapeOrientation, type ShapeType, type SurfaceData, type SurfaceFrame, type SurfaceKind, type SweepAdvancedOptions, type SweepFullOptions, type SweepOrientedOptions, type ThreadGroove, type StepExportOptions, type StepSchema, type SplitOptions, type SubShapeType, type SweepToleranceOptions, type TessellateOptions, type UVBounds, type Vec3, type WireframeOptions, type WireframeSource, } from "./types.js";
export { XCAFDocument, type EmscriptenFS } from "./xcaf-document.js";
import { XCAFDocument as XCAFDocumentImpl } from "./xcaf-document.js";
export { renderMultiviewSVG, renderShapeSVG, type MultiviewSvgOptions, type SvgViewOptions, type ViewName, } from "./svg.js";
export { renderMultiviewPNG, renderShapePNG, type MultiviewPngOptions, type PngViewOptions, } from "./png.js";
import { type MultiviewPngOptions, type PngViewOptions } from "./png.js";
import { type MultiviewSvgOptions, type SvgViewOptions, type ViewName } from "./svg.js";
import type { AlignAnchor, ApproximatePointsOptions, BoundingBox, ChamferDistance, CurveData, CurveKind, CurvatureData, EdgeData, EvolutionData, FillSurfaceBoundary, FillSurfaceOptions, FilletRadius, IndexedAncestors, InitOptions, Mesh, MeshBatchData, NeutralPlane, NurbsCurveData, NurbsSurfaceInput, OffsetFacesOptions, PointClassification, ProjectionData, Ray, RayHit, ShapeHandle, ShapeQueryResult, ShapeOrientation, ShapeType, StepExportOptions, SplitOptions, SubShapeType, SurfaceData, SurfaceKind, SweepAdvancedOptions, SweepFullOptions, SweepOrientedOptions, ThreadGroove, TessellateOptions, WireframeOptions, BoundingBoxOptions, BooleanOp, BooleanOpOptions, UVBounds, Vec3 } from "./types.js";
import { JoinType, SweepMode, TransitionMode } from "./types.js";
import type { OcctWasmModule, OcctRawKernel } from "./raw-types.js";
export type { OcctWasmModule, OcctRawKernel } from "./raw-types.js";
/**
 * OCCT kernel compiled to WASM. Arena-based shape management
 * with branded handle types for type safety.
 *
 * Create via `OcctKernel.init()`. Dispose via `kernel[Symbol.dispose]()` or
 * the `using` keyword. A FinalizationRegistry safety net catches leaked
 * instances, but deterministic disposal is strongly preferred.
 */
export declare class OcctKernel {
    #private;
    private constructor();
    /**
     * Initialize the WASM module and create a kernel instance.
     *
     * @example
     * ```ts
     * // Auto-detect (works in browser, Node.js, and Workers):
     * const kernel = await OcctKernel.init();
     *
     * // Explicit WASM location:
     * const kernel = await OcctKernel.init({ wasm: '/path/to/occt-wasm.wasm' });
     *
     * // From pre-fetched binary:
     * const binary = await fetch('/occt-wasm.wasm').then(r => r.arrayBuffer());
     * const kernel = await OcctKernel.init({ wasm: binary });
     * ```
     */
    static init(options?: InitOptions): Promise<OcctKernel>;
    /** Create an axis-aligned box solid with the given dimensions (BRepPrimAPI_MakeBox).
     * @throws OcctError if dimensions are non-positive */
    makeBox(dx: number, dy: number, dz: number): ShapeHandle;
    /** Create a box solid from two opposite corner points.
     * @throws OcctError if corners are coincident */
    makeBoxFromCorners(corner1: Vec3, corner2: Vec3): ShapeHandle;
    /** Create a cylinder solid centered on the Z axis (BRepPrimAPI_MakeCylinder).
     * @throws OcctError */
    makeCylinder(radius: number, height: number): ShapeHandle;
    /** Create a sphere solid at the origin (BRepPrimAPI_MakeSphere).
     * @throws OcctError */
    makeSphere(radius: number): ShapeHandle;
    /** Create a cone (or truncated cone) solid along the Z axis (BRepPrimAPI_MakeCone).
     * @param r1 - bottom radius
     * @param r2 - top radius (0 for a full cone)
     * @throws OcctError */
    makeCone(r1: number, r2: number, height: number): ShapeHandle;
    /** Create a torus solid at the origin (BRepPrimAPI_MakeTorus).
     * @throws OcctError */
    makeTorus(majorRadius: number, minorRadius: number): ShapeHandle;
    /**
     * Infinite half-space solid bounded by the plane through `origin` with the
     * given `normal`. The solid fills the side the normal points into — useful
     * as an unbounded boolean cutting tool.
     */
    halfSpace(origin: Vec3, normal: Vec3): ShapeHandle;
    /** Create an ellipsoid solid at the origin by scaling a sphere.
     * @param rx - radius along X
     * @param ry - radius along Y
     * @param rz - radius along Z
     * @throws OcctError */
    makeEllipsoid(rx: number, ry: number, rz: number): ShapeHandle;
    /** Create a rectangular planar face on the XY plane at the origin.
     * @throws OcctError */
    makeRectangle(width: number, height: number): ShapeHandle;
    /** Boolean union (BRepAlgoAPI_Fuse). Combines two shapes into one.
     * @throws OcctError */
    fuse(a: ShapeHandle, b: ShapeHandle): ShapeHandle;
    /** Boolean subtraction (BRepAlgoAPI_Cut). Removes b from a.
     * @throws OcctError */
    cut(a: ShapeHandle, b: ShapeHandle): ShapeHandle;
    /** Boolean intersection (BRepAlgoAPI_Common). Keeps only the overlapping volume.
     * @throws OcctError */
    common(a: ShapeHandle, b: ShapeHandle): ShapeHandle;
    /** Boolean intersection — alias for common (BRepAlgoAPI_Common).
     * @throws OcctError */
    intersect(a: ShapeHandle, b: ShapeHandle): ShapeHandle;
    /** Compute the intersection edges/vertices of two shapes (BRepAlgoAPI_Section).
     * @returns A compound of edges/vertices at the intersection
     * @throws OcctError */
    section(a: ShapeHandle, b: ShapeHandle): ShapeHandle;
    /**
     * Section `shape` with the infinite plane through `origin` with the given
     * `normal`. Returns a compound of the intersection edges.
     *
     * The plane overload of {@link OcctKernel.section}: no face has to be built
     * and sized to span the shape. The edges keep their analytic geometry — the
     * section of a cylinder is a circle edge with an exact radius — so lengths
     * and areas measured from the result do not carry a tessellation error.
     * @throws OcctError */
    sectionPlane(shape: ShapeHandle, origin: Vec3, normal: Vec3): ShapeHandle;
    /** Fuse all shapes in the array into a single shape.
     * @throws OcctError */
    fuseAll(shapes: ShapeHandle[]): ShapeHandle;
    /** Subtract all tool shapes from the base shape.
     * @throws OcctError */
    cutAll(shape: ShapeHandle, tools: ShapeHandle[]): ShapeHandle;
    /**
     * Split a shape using tool shapes as splitting surfaces
     * (`BRepAlgoAPI_Splitter`). With no options this calls the plain `split`
     * entry point; with options it forwards the splitter's fuzzy, glue,
     * non-destructive and check-inverted setters.
     * @returns A compound of the split fragments
     * @throws OcctError */
    split(shape: ShapeHandle, tools: ShapeHandle[], options?: SplitOptions): ShapeHandle;
    /**
     * General-fuse cell selection: the union of all regions covered by two or
     * more of the inputs. Unlike {@link fuseAll} (which keeps every cell), this
     * keeps only the overlap regions via BOPAlgo_CellsBuilder.
     */
    intersectionCells(shapes: ShapeHandle[]): ShapeHandle;
    /** Extrude a shape along a direction vector (BRepPrimAPI_MakePrism).
     * @param dx - extrusion vector X component
     * @param dy - extrusion vector Y component
     * @param dz - extrusion vector Z component
     * @throws OcctError */
    extrude(shape: ShapeHandle, dx: number, dy: number, dz: number): ShapeHandle;
    /** Revolve a shape around an axis (BRepPrimAPI_MakeRevol).
     * @param axis - rotation axis defined by a point and direction
     * @param angleRad - sweep angle in radians (2*PI for full revolution)
     * @throws OcctError */
    revolve(shape: ShapeHandle, axis: {
        point: Vec3;
        direction: Vec3;
    }, angleRad: number): ShapeHandle;
    /**
     * Fillet edges of a solid in one BRepFilletAPI_MakeFillet operation.
     *
     * @param radius - One radius for every edge, or one per edge (an array as
     *     long as `edges`). Each is a constant radius or a `{ start, end }` pair
     *     that varies linearly along the edge. Tangent-continuous edges form one
     *     fillet whose radius cannot jump, so two such edges that meet must
     *     agree on the radius at their shared vertex; an edge of the chain left
     *     out blends between its neighbours' radii. A taper may run out to 0
     *     only at an open end of its chain, never at a joint inside it or on a
     *     closed loop.
     * @throws OcctError, naming the edges of any contour that could not be built,
     *     of a tangent joint whose radii disagree, or with a 0 the fillet continues past
     */
    fillet(solid: ShapeHandle, edges: ShapeHandle[], radius: FilletRadius | readonly FilletRadius[]): ShapeHandle;
    /**
     * Chamfer edges of a solid in one BRepFilletAPI_MakeChamfer operation.
     *
     * @param distance - One setback for every edge, or one per edge (an array
     *     as long as `edges`). Each is a symmetric distance or an asymmetric
     *     `{ distance1, distance2, referenceFace? }`; see {@link ChamferDistance}.
     * @throws OcctError, naming the edges of any contour that could not be built
     */
    chamfer(solid: ShapeHandle, edges: ShapeHandle[], distance: ChamferDistance | readonly ChamferDistance[]): ShapeHandle;
    /**
     * Chamfer edges by a setback `distance` on a reference face and an angle
     * from that face, in one operation.
     *
     * @param distance - One distance, or one per edge.
     * @param angleDeg - One angle in degrees (strictly between 0 and 90), or one per edge.
     * @param referenceFaces - One face per edge, each adjacent to its edge.
     *     Omitted, every edge uses its first adjacent face. Tangent-continuous
     *     edges share one chamfer. Measured from faces on opposite sides, theirs
     *     must make the same setbacks all along the chain, and both faces must
     *     run straight away from the edge.
     * @throws OcctError
     */
    chamferDistAngle(solid: ShapeHandle, edges: ShapeHandle[], distance: number | readonly number[], angleDeg: number | readonly number[], referenceFaces?: readonly ShapeHandle[]): ShapeHandle;
    /** Apply an asymmetric (two-distance) chamfer to a single edge
     * (BRepFilletAPI_MakeChamfer): `distance1` is set back on the reference face,
     * `distance2` on the edge's other adjacent face. Omit `referenceFace` to use
     * the first face adjacent to the edge; pass one (or swap the two distances)
     * to control which side gets `distance1`. A given `referenceFace` must be
     * adjacent to `edge`.
     * @throws OcctError */
    chamferAsymmetric(solid: ShapeHandle, edge: ShapeHandle, distance1: number, distance2: number, referenceFace?: ShapeHandle): ShapeHandle;
    /**
     * Hollow a solid by removing the listed faces and offsetting remaining
     * faces inward by `thickness`. A negative `thickness` grows the walls
     * outward. Throws if nothing is left of the solid, if the depth is too
     * large for the solid (the walls are thinner than the depth, or a convex
     * curve is tighter than it), if the result is the input as it was, or if
     * the result is not a valid solid while the input is valid.
     *
     * OCCT cannot grow the walls outward around a concave edge. There the
     * shell is the offset of the solid, less the solid, less all that lies past
     * the plane of each open face. That needs open faces that are flat faces of
     * the solid, a solid that does not reach past their planes, and no other
     * face on those planes. {@link OcctKernel.shellWithHistory} has no such
     * fallback and throws.
     *
     * @param tolerance - OCCT precision for the thick-solid reconstruction.
     *     Use `1e-6` for precise shells (matches brepjs default); `1e-3` is a
     *     coarser legacy value that survives more inputs but produces
     *     different topology than brepjs.
     * @param joinType - How the walls meet where the offset faces move apart.
     *     `JoinType.Arc` (the default) rounds those edges with a radius equal
     *     to `thickness`; `JoinType.Intersection` extends the faces until they
     *     meet and keeps the edges sharp. OCCT's 3D offsets do not implement
     *     `JoinType.Tangent`, so the type excludes it, and the method throws
     *     for it.
     */
    shell(solid: ShapeHandle, facesToRemove: ShapeHandle[], thickness: number, tolerance: number, joinType?: JoinType.Arc | JoinType.Intersection): ShapeHandle;
    /**
     * Offset all faces of a solid by `distance`. A compound around one shape,
     * as a boolean result can be, offsets as that shape. Throws if the offset
     * leaves no shape. An inward offset also throws if nothing is left of the
     * solid or if the result is the input as it was. Any offset throws if the
     * result is not a valid solid while the input is valid.
     *
     * @param tolerance - OCCT precision for the offset reconstruction. Use
     *     `1e-6` for precise offsets (matches brepjs default); `1e-3` is a
     *     coarser legacy value.
     * @param joinType - How faces meet where they move apart: `JoinType.Arc`
     *     (the default) rounds, `JoinType.Intersection` stays sharp. See
     *     {@link OcctKernel.shell}.
     */
    offset(solid: ShapeHandle, distance: number, tolerance: number, joinType?: JoinType.Arc | JoinType.Intersection): ShapeHandle;
    /**
     * Move faces of a solid along their normals, as a "move face" or "offset
     * face" feature does. The faces around a moved face extend or trim to meet
     * it, and the edges stay sharp. Use it to add clearance to a bore or a
     * pocket, or to grow a boss. A compound around one solid, as a boolean
     * result can be, offsets as that solid.
     *
     * A face's distance also moves every face that is tangent to it, through
     * any number of tangent faces. Thus a fillet stays tangent to the face it
     * blends. Two selected faces in one tangent chain must have the same
     * distance.
     *
     * When no face moves, the result is a new handle to the solid. Throws if a
     * face is not a face of the solid, if a distance moves a face past the
     * faces around it, or if the result is not a valid solid.
     *
     * @param faces - A face of `solid`, or several.
     * @param distance - One distance, or one for each face. A positive distance
     *     moves a face out of the material, and a negative one moves it in:
     *     `-0.2` on a bore wall makes the bore 0.2 larger in radius.
     * @param tolerance - OCCT precision for the offset reconstruction. Use
     *     `1e-6` for precise offsets (matches brepjs default).
     * @param options - `others` moves every other face by that distance.
     * @throws OcctError naming two faces of one tangent chain with different
     *     distances
     */
    offsetFaces(solid: ShapeHandle, faces: ShapeHandle | readonly ShapeHandle[], distance: number | readonly number[], tolerance: number, options?: OffsetFacesOptions): ShapeHandle;
    /**
     * Stretch a shape at a plane. The part on the `normal` side of the plane
     * through `origin` moves by `distance` along `normal`. The faces that cross
     * the plane get longer or shorter, so they stay joined to the part that
     * moves. A negative distance takes out a slab of that thickness behind the
     * plane. Use it to make a part longer or shorter and keep its fillets,
     * holes, and pockets as they are.
     *
     * The shape between the plane and its moved copy must be a prism along
     * `normal`. Each face that crosses that slab must be a plane parallel to
     * `normal`, a cylinder with its axis along `normal`, or an extrusion along
     * `normal`. The result has the same faces, edges, and vertices as the
     * shape. When `distance` is 0, the result is a new handle to the shape.
     *
     * @param normal - The direction of the move. It does not need to be a unit
     *     vector.
     * @throws OcctError naming the face, edge, or vertex that makes the slab
     *     something other than a prism
     */
    stretch(shape: ShapeHandle, origin: Vec3, normal: Vec3, distance: number): ShapeHandle;
    /**
     * Move a planar face of a shape along its outward normal, and stretch the
     * shape behind it to stay joined. A positive distance moves the face out of
     * the material, and a negative one moves it in.
     *
     * The shape stretches at the prism section behind the face that is nearest
     * to it, as {@link OcctKernel.stretch} does at a plane. Thus everything
     * between the face and that section moves with the face: on a box with
     * rounded vertical edges, the end wall and its two rounds move, and the
     * rounds keep their radius. A negative distance skips a section that is
     * not longer than the distance. When `distance` is 0, the result is a new
     * handle to the shape.
     *
     * @param face - A planar face of `shape`.
     * @throws OcctError when no section behind the face is a prism along its
     *     normal, or when a negative distance is longer than that section
     */
    stretchFace(shape: ShapeHandle, face: ShapeHandle, distance: number): ShapeHandle;
    /**
     * Tilt faces of a shape by a draft angle, all in one
     * BRepOffsetAPI_DraftAngle operation (planar, cylindrical and conical
     * faces only).
     *
     * @param faces - A face of `shape`, or several. Faces of an earlier result
     *     are rejected: draft them together in one call instead.
     * @param angleRad - One angle in radians, or one per face. A positive angle
     *     removes material on the side `direction` points to.
     * @param direction - The pull (demolding) direction.
     * @param neutralPlane - The plane where each face keeps its section.
     *     Defaults to the XY plane through the origin.
     * @throws OcctError naming a face that cannot be drafted
     */
    draft(shape: ShapeHandle, faces: ShapeHandle | readonly ShapeHandle[], angleRad: number | readonly number[], direction: Vec3, neutralPlane?: NeutralPlane): ShapeHandle;
    pipe(profile: ShapeHandle, spine: ShapeHandle): ShapeHandle;
    simplePipe(profile: ShapeHandle, spine: ShapeHandle): ShapeHandle;
    /**
     * Loft a solid (or shell) through a sequence of wire profiles.
     *
     * @param ruled - When `true`, sections are joined by ruled (linear)
     *     surfaces; when `false`, by smooth B-spline surfaces. The two modes
     *     produce dramatically different topology for the same input.
     */
    loft(wires: ShapeHandle[], isSolid: boolean, ruled: boolean): ShapeHandle;
    loftWithVertices(wires: ShapeHandle[], isSolid: boolean, ruled: boolean, startVertex: ShapeHandle, endVertex: ShapeHandle): ShapeHandle;
    /**
     * Cut a round channel along each edge, where {@link fillet} would round it
     * off: the solid less everything within `radius` of the edges, as a circle
     * swept along them would cut it. On an edge where two faces meet at a right
     * angle, that leaves a quarter-round scoop. The edges may be curved, as the
     * rim of a cylinder or a hole is.
     *
     * Edges that meet in pairs are swept as one chain with mitered corners, so
     * a pocket's rim comes out sharp at its inner corners. Where a chain ends
     * against a flat face that its edge runs into at a slant, the scoop runs on
     * to that face, within the face, and no further. At any other end it stops
     * square, as it does at a wall that rises from the end of the edge or at a
     * face within 3 degrees of the edge's direction.
     *
     * An edge of an inside corner is scooped on all three quarters of the
     * round, as that is the part of it inside the solid.
     *
     * Throws if an edge is not between two faces of the solid, if an edge has
     * a corner inside it (split it there first), or if nothing is left. It
     * also throws where the scoop would cross itself: the radius is not less
     * than the radius of a curved edge, two parts of a chain are closer than
     * twice the radius, or an edge is too short for the corners at its ends.
     */
    filletConcave(solid: ShapeHandle, edges: ShapeHandle[], radius: number): ShapeHandle;
    sweep(wire: ShapeHandle, spine: ShapeHandle, transitionMode?: TransitionMode): ShapeHandle;
    sweepPipeShell(profile: ShapeHandle, spine: ShapeHandle, freenet?: boolean, smooth?: boolean): ShapeHandle;
    /**
     * Sweep a profile wire along a spine wire with explicit profile-orientation
     * control. `up` is required for {@link SweepMode.FixedUp} (the constant
     * binormal direction); `auxSpine` is required for {@link SweepMode.Auxiliary}
     * (the guide wire). Both are ignored for the other modes.
     *
     * In `options`, `curvilinearEquivalence` and `contact` apply to
     * {@link SweepMode.Auxiliary} only; the tolerances apply to every mode and
     * are absolute, not relative to model size. See
     * {@link SweepOrientedOptions}.
     */
    sweepOriented(profile: ShapeHandle, spine: ShapeHandle, mode?: SweepMode, up?: Vec3, auxSpine?: ShapeHandle, options?: SweepOrientedOptions): ShapeHandle;
    /**
     * Sweep a profile along a spine with the full control surface: the
     * orientation modes of {@link OcctKernel.sweepOriented}, the corner
     * transitions of {@link OcctKernel.sweepPipeShell}, and the profile
     * placement neither of them exposes.
     *
     * Prefer this for new code. The other two remain for callers bound to
     * their existing raw arity.
     */
    sweepAdvanced(profile: ShapeHandle, spine: ShapeHandle, options?: SweepAdvancedOptions): ShapeHandle;
    /**
     * Sweep with the complete control surface: everything
     * {@link OcctKernel.sweepAdvanced} accepts, plus a spine support surface,
     * the approximation budget, and a homothetic scaling law.
     *
     * Prefer this for new code. The narrower sweep entry points remain for
     * callers bound to their existing raw arity.
     */
    sweepFull(profile: ShapeHandle, spine: ShapeHandle, options?: SweepFullOptions): ShapeHandle;
    draftPrism(shape: ShapeHandle, dx: number, dy: number, dz: number, angleDeg: number): ShapeHandle;
    makeVertex(x: number, y: number, z: number): ShapeHandle;
    makeEdge(v1: ShapeHandle, v2: ShapeHandle): ShapeHandle;
    makeLineEdge(start: Vec3, end: Vec3): ShapeHandle;
    /**
     * Create a full circle edge. It starts and ends along `xDir`, projected into
     * the plane normal to `normal`; without `xDir`, OCCT picks the start from the
     * normal alone.
     * @throws OcctError if the radius is negative or `normal` is zero. With `xDir`,
     * also if the radius is 0, or if `xDir` is zero or parallel to `normal`
     */
    makeCircleEdge(center: Vec3, normal: Vec3, radius: number, xDir?: Vec3): ShapeHandle;
    makeCircleArc(center: Vec3, normal: Vec3, radius: number, startAngle: number, endAngle: number): ShapeHandle;
    makeArcEdge(start: Vec3, mid: Vec3, end: Vec3): ShapeHandle;
    makeEllipseEdge(center: Vec3, normal: Vec3, majorRadius: number, minorRadius: number): ShapeHandle;
    /**
     * Create an elliptical arc edge. The major axis runs along `xDir`, projected
     * into the plane normal to `normal`; without `xDir`, OCCT picks it from the
     * normal alone.
     * @throws OcctError if `xDir` is parallel to `normal`
     */
    makeEllipseArc(center: Vec3, normal: Vec3, majorRadius: number, minorRadius: number, startAngle: number, endAngle: number, xDir?: Vec3): ShapeHandle;
    /**
     * Create a hyperbolic arc edge. The hyperbola is centered at `center` with
     * the given `majorRadius` and `minorRadius` in the plane defined by `normal`.
     * `startParam` and `endParam` are hyperbolic parameters (not angles).
     * @throws OcctError if a value is not finite, a direction is zero, radii are non-positive,
     *   `startParam >= endParam`, or the arc ends overflow
     */
    makeHyperbolaArc(center: Vec3, normal: Vec3, majorRadius: number, minorRadius: number, startParam: number, endParam: number, xDir?: Vec3): ShapeHandle;
    /**
     * Create a parabolic arc edge. The parabola has its vertex at `vertex` with
     * the given `focal` distance in the plane defined by `normal`.
     * `startParam` and `endParam` are parabolic parameters (not angles).
     * @throws OcctError if a value is not finite, a direction is zero, focal is non-positive,
     *   or `startParam >= endParam`
     */
    makeParabolaArc(vertex: Vec3, normal: Vec3, focal: number, startParam: number, endParam: number, xDir?: Vec3): ShapeHandle;
    makeBezierEdge(controlPoints: Vec3[]): ShapeHandle;
    makeBSplineEdge(poles: number[], weights: number[], knots: number[], multiplicities: number[], degree: number, periodic?: boolean): ShapeHandle;
    makeTangentArc(start: Vec3, tangent: Vec3, end: Vec3): ShapeHandle;
    makeHelixWire(origin: Vec3, axis: Vec3, pitch: number, height: number, radius: number): ShapeHandle;
    /**
     * A helix with an explicit handedness: right-handed (the default) winds
     * counter-clockwise about `axis` as it climbs, left-handed clockwise. The
     * two are mirror images over the same pitch, height and radius.
     *
     * Prefer this for new code. {@link OcctKernel.makeHelixWire} remains for
     * callers bound to its existing raw arity, and is always right-handed.
     */
    makeHelixWireHanded(origin: Vec3, axis: Vec3, pitch: number, height: number, radius: number, leftHanded?: boolean): ShapeHandle;
    /**
     * The solid a right-handed thread removes from a cylinder, built from its
     * known curves rather than swept, so cutting it needs no intersection to
     * be found. It runs `length` along `axis` from `origin`, and its cover
     * faces lie on the cylinder of `coverRadius` about that axis: a root
     * outside the cover is a tapped hole's groove, one inside a shaft's.
     * The ends are flat, level with `origin` and `length`.
     *
     * Faces come in order: cover, lower flank, root, upper flank, in patches
     * of under a turn, then the end at `origin` and the end at `length`.
     *
     * `groove.tolerance` trades accuracy for a lighter solid: see
     * {@link ThreadGroove.tolerance}.
     */
    threadGroove(origin: Vec3, axis: Vec3, groove: ThreadGroove): ShapeHandle;
    makeWire(edges: ShapeHandle[]): ShapeHandle;
    makeFace(wire: ShapeHandle): ShapeHandle;
    makeNonPlanarFace(wire: ShapeHandle): ShapeHandle;
    /**
     * Fill a closed boundary with a smooth face (OCCT's N-sided filling).
     * Bare edges are matched in position only; an edge given with a
     * `support` face is met tangentially (or with matching curvature), so the
     * filling blends into its neighbour. `options.points` and
     * `options.guides` pull the interior through given points and curves.
     */
    fillSurface(boundary: FillSurfaceBoundary[], options?: FillSurfaceOptions): ShapeHandle;
    /**
     * An edge lying on `face`'s surface through `points`, which are first
     * approximated by a curve within `tolerance`. Points off the surface are
     * projected onto it. `closed` joins the last point back to the first.
     */
    edgeOnSurface(face: ShapeHandle, points: Vec3[], tolerance?: number, closed?: boolean): ShapeHandle;
    addHolesInFace(face: ShapeHandle, holeWires: ShapeHandle[]): ShapeHandle;
    removeHolesFromFace(face: ShapeHandle, holeIndices: number[]): ShapeHandle;
    makeSolid(shell: ShapeHandle): ShapeHandle;
    sew(shapes: ShapeHandle[], tolerance?: number): ShapeHandle;
    sewAndSolidify(faces: ShapeHandle[], tolerance?: number): ShapeHandle;
    buildSolidFromFaces(faces: ShapeHandle[], tolerance?: number): ShapeHandle;
    makeCompound(shapes: ShapeHandle[]): ShapeHandle;
    buildTriFace(a: Vec3, b: Vec3, c: Vec3): ShapeHandle;
    makeFaceOnSurface(face: ShapeHandle, wire: ShapeHandle): ShapeHandle;
    makeNullShape(): ShapeHandle;
    translate(shape: ShapeHandle, dx: number, dy: number, dz: number): ShapeHandle;
    /**
     * Translate along X so the chosen bounding-box anchor lands at `target`.
     * Returns a new shape; the input is left untouched.
     */
    alignX(shape: ShapeHandle, target?: number, anchor?: AlignAnchor): ShapeHandle;
    /** Translate along Y so the chosen bounding-box anchor lands at `target`. */
    alignY(shape: ShapeHandle, target?: number, anchor?: AlignAnchor): ShapeHandle;
    /** Translate along Z so the chosen bounding-box anchor lands at `target`. */
    alignZ(shape: ShapeHandle, target?: number, anchor?: AlignAnchor): ShapeHandle;
    rotate(shape: ShapeHandle, axis: {
        point: Vec3;
        direction: Vec3;
    }, angleRad: number): ShapeHandle;
    scale(shape: ShapeHandle, center: Vec3, factor: number): ShapeHandle;
    mirror(shape: ShapeHandle, point: Vec3, normal: Vec3): ShapeHandle;
    copy(shape: ShapeHandle): ShapeHandle;
    /** Apply a 3x4 row-major affine transformation matrix (12 doubles: [r00,r01,r02,tx, r10,r11,r12,ty, r20,r21,r22,tz]). */
    transform(shape: ShapeHandle, matrix: number[]): ShapeHandle;
    /**
     * Re-tag a shape with a `TopLoc_Location` from a 3x4 row-major affine matrix
     * (same 12-double layout as {@link transform}). Shares the underlying topology
     * instead of deep-copying it, so a pure move is O(1).
     */
    located(shape: ShapeHandle, matrix: number[]): ShapeHandle;
    /**
     * Apply any 3x4 row-major matrix (12 doubles), non-uniform scale and shear
     * included. Faces and edges come back as B-spline or Bezier geometry, flat
     * faces and straight edges too.
     */
    generalTransform(shape: ShapeHandle, matrix: number[]): ShapeHandle;
    linearPattern(shape: ShapeHandle, direction: Vec3, spacing: number, count: number): ShapeHandle;
    circularPattern(shape: ShapeHandle, center: Vec3, axis: Vec3, angle: number, count: number): ShapeHandle;
    /** Compose two 3x4 row-major transformation matrices. Returns a 12-element array. */
    composeTransform(m1: number[], m2: number[]): number[];
    /** Translate multiple shapes by their respective offsets in a single WASM call. */
    translateBatch(shapes: ShapeHandle[], offsets: number[]): ShapeHandle[];
    /**
     * Fuse, cut or intersect any number of arguments with any number of tools in
     * one boolean, with OCCT's glue, fuzzy and simplification options and face
     * history for the hashes given. With no options this matches `fuseAll` /
     * `cutAll` and the two-shape booleans.
     * @throws OcctError
     */
    booleanOp(op: BooleanOp, args: ShapeHandle[], tools: ShapeHandle[], options?: BooleanOpOptions): EvolutionData;
    /**
     * Chain boolean operations in a single WASM call. With no operations it
     * returns a new handle to `base`.
     */
    booleanPipeline(base: ShapeHandle, opCodes: BooleanOp[], tools: ShapeHandle[]): ShapeHandle;
    /** Query multiple shapes in a single WASM call: bbox, volume, area, center of mass, type, validity. */
    queryBatch(shapes: ShapeHandle[]): ShapeQueryResult[];
    /** Fillet multiple solids in a single WASM call. */
    filletBatch(ops: Array<{
        solid: ShapeHandle;
        edges: ShapeHandle[];
        radius: number;
    }>): ShapeHandle[];
    /** Apply 3x4 affine transforms to multiple shapes in a single WASM call. */
    transformBatch(shapes: ShapeHandle[], matrices: number[]): ShapeHandle[];
    /** Rotate multiple shapes in a single WASM call. */
    rotateBatch(shapes: ShapeHandle[], params: number[]): ShapeHandle[];
    /** Scale multiple shapes in a single WASM call. */
    scaleBatch(shapes: ShapeHandle[], params: number[]): ShapeHandle[];
    /** Mirror multiple shapes in a single WASM call. */
    mirrorBatch(shapes: ShapeHandle[], params: number[]): ShapeHandle[];
    getShapeType(shape: ShapeHandle): ShapeType;
    /** True if the shape is a compound. */
    isCompound(shape: ShapeHandle): boolean;
    /** True if the shape is a comp-solid. */
    isCompSolid(shape: ShapeHandle): boolean;
    /** True if the shape is a solid. */
    isSolid(shape: ShapeHandle): boolean;
    /** True if the shape is a shell. */
    isShell(shape: ShapeHandle): boolean;
    /** True if the shape is a face. */
    isFace(shape: ShapeHandle): boolean;
    /** True if the shape is a wire. */
    isWire(shape: ShapeHandle): boolean;
    /** True if the shape is an edge. */
    isEdge(shape: ShapeHandle): boolean;
    /** True if the shape is a vertex. */
    isVertex(shape: ShapeHandle): boolean;
    getSubShapes(shape: ShapeHandle, type: SubShapeType): ShapeHandle[];
    /** Count sub-shapes of a type without materialising a handle per sub-shape. */
    subShapeCount(shape: ShapeHandle, type: SubShapeType): number;
    /**
     * Deduplicated hashes of a shape's sub-shapes, with no per-sub-shape handle
     * allocation. Use for hash-only paths (face-hash collection, tagging) that
     * would otherwise iterate {@link getSubShapes} handles just to release them.
     */
    subShapeHashes(shape: ShapeHandle, type: SubShapeType, hashUpperBound: number): number[];
    downcast(shape: ShapeHandle, targetType: SubShapeType): ShapeHandle;
    distanceBetween(a: ShapeHandle, b: ShapeHandle): number;
    /**
     * The distance between two shapes, with a point on each shape that is this far from the other
     * point. Where more than one pair of points is closest, the result is one of them.
     */
    closestPoints(a: ShapeHandle, b: ShapeHandle): {
        distance: number;
        pointOnA: Vec3;
        pointOnB: Vec3;
    };
    isSame(a: ShapeHandle, b: ShapeHandle): boolean;
    isEqual(a: ShapeHandle, b: ShapeHandle): boolean;
    isNull(shape: ShapeHandle): boolean;
    hashCode(shape: ShapeHandle, upperBound: number): number;
    shapeOrientation(shape: ShapeHandle): ShapeOrientation;
    sharedEdges(faceA: ShapeHandle, faceB: ShapeHandle): ShapeHandle[];
    adjacentFaces(shape: ShapeHandle, face: ShapeHandle): ShapeHandle[];
    iterShapes(shape: ShapeHandle): ShapeHandle[];
    /** Returns a flat array mapping edge hashes to face hashes. */
    edgeToFaceMap(shape: ShapeHandle, hashUpperBound: number): number[];
    /**
     * Where each of `part`'s sub-shapes of one type sits in `shape`, by position:
     * entry `i` is the index in `getSubShapes(shape, type)` of
     * `getSubShapes(part, type)[i]` (the one that {@link isSame} finds), or -1
     * where `shape` does not hold it. Unlike a hash, no two sub-shapes of a shape
     * share a position.
     *
     * One call maps a whole part, such as one solid of a boolean's result, into
     * the result, with no handle per sub-shape. A type includes `part` itself, so
     * `subShapesIndexed(shape, solid, "solid")[0]` is where one solid sits. Pass an
     * operation's input as `part` to find where the sub-shapes it left untouched
     * sit in its result. `shape` caches its sub-shape lists until it is released.
     */
    subShapesIndexed(shape: ShapeHandle, part: ShapeHandle, type: SubShapeType): number[];
    /**
     * Which of a shape's sub-shapes of `ancestorType` hold each of its sub-shapes
     * of `subType`, all by position (index in {@link getSubShapes} order), as
     * `TopExp::MapShapesAndAncestors` answers by shape. One call answers edge to
     * faces, vertex to edges, vertex to faces, or any pair where `ancestorType` holds
     * `subType`.
     *
     * Sub-shape `i`'s holders are `values` from `offsets[i]` up to
     * `offsets[i + 1]`, each once and ascending: a seam edge names its face once,
     * and a sub-shape that nothing of `ancestorType` holds, such as a free edge,
     * has none. {@link edgeToFaceMap} answers edge to faces by hash, which two
     * sub-shapes can share. `shape` keeps its index of sub-shapes, and the answer
     * with it, until it is released.
     *
     * @throws When `ancestorType` is not a kind that holds `subType`.
     */
    ancestorsIndexed(shape: ShapeHandle, subType: Exclude<SubShapeType, "compound">, ancestorType: Exclude<SubShapeType, "vertex">): IndexedAncestors;
    /** Tessellate a shape into a triangle mesh. Returns copied data (safe to keep). */
    tessellate(shape: ShapeHandle, options?: TessellateOptions): Mesh;
    /**
     * Sample edges as polylines for wireframe rendering.
     *
     * Degenerate edges (sphere poles, cone apexes) are skipped. Pass a number
     * for the chord deflection, or a `WireframeOptions` to source the points
     * from the stored mesh polygons instead (see `WireframeSource`).
     */
    wireframe(shape: ShapeHandle, options?: number | WireframeOptions): EdgeData;
    hasTriangulation(shape: ShapeHandle): boolean;
    /** Tessellate with face group data (per-face triangle ranges + hashes). */
    meshShape(shape: ShapeHandle, options?: TessellateOptions): Mesh;
    /** Tessellate multiple shapes in a single WASM call. */
    meshBatch(shapes: ShapeHandle[], options?: TessellateOptions): MeshBatchData;
    importStep(data: string | ArrayBuffer): ShapeHandle;
    /**
     * Export a shape as STEP text.
     *
     * @param options - `unit` picks the length unit the file is written in
     *     (default millimeters); the geometry is scaled to match. `schema`
     *     picks the application protocol (default AP214).
     */
    exportStep(shape: ShapeHandle, options?: StepExportOptions): string;
    /**
     * Import an STL mesh. A string is ASCII STL; bytes may be binary or ASCII
     * STL and are passed through untouched (no text decoding).
     */
    importStl(data: string | ArrayBuffer | Uint8Array): ShapeHandle;
    /**
     * Export STL. Binary STL (the default) comes back as bytes; pass
     * `ascii: true` for the text format as a string.
     */
    exportStl(shape: ShapeHandle, linearDeflection?: number, ascii?: false): Uint8Array;
    exportStl(shape: ShapeHandle, linearDeflection: number | undefined, ascii: true): string;
    exportStl(shape: ShapeHandle, linearDeflection: number | undefined, ascii: boolean): string | Uint8Array;
    toBREP(shape: ShapeHandle): string;
    fromBREP(data: string): ShapeHandle;
    /** Serialize a shape to binary BREP (smaller/faster than the text format). */
    toBREPBinary(shape: ShapeHandle): Uint8Array;
    /** Load a shape from binary BREP produced by {@link toBREPBinary}. */
    fromBREPBinary(data: Uint8Array): ShapeHandle;
    cacheStep(stepData: string | ArrayBuffer): string;
    loadCached(brep: string): ShapeHandle;
    /**
     * Compute the axis-aligned bounding box of a shape.
     *
     * By default the box is precise: it reaches each surface's true extrema,
     * so the bounds are the same whether or not the shape has been
     * tessellated. (Loose bounds were the source of the uniform 1.2 mm shift
     * versus brepjs in occt-wasm 2.0.) On BSpline and Bezier faces, where
     * `BRepBndLib::AddOptimal`'s sampled search can stop short of an extreme,
     * each extreme is pinned down by subdividing the face's control net until
     * its convex hull can no longer exceed the best point found. That
     * extremum search is what costs time on curved geometry with no mesh: on a
     * filleted box the precise box takes about 100 times as long as the loose
     * one. On planar shapes both are fast.
     *
     * `{ precise: false }` switches to `BRepBndLib::Add`: analytic extents,
     * BSpline control hulls, plus the shape tolerance. The result always
     * contains the precise box, which makes it the right choice for culling
     * or scene fitting of unmeshed freeform geometry (fillets, lofts, STEP
     * imports).
     *
     * `{ useTriangulation: true }` bounds an existing triangulation instead,
     * in either mode. Far faster on a meshed shape, but only as tight as that
     * mesh: on a 2.0-deflection mesh it overshot a 26 mm extent by 1.8 mm, and
     * on a 0.1-deflection mesh by 0.16 mm. With no triangulation present it
     * changes nothing.
     */
    getBoundingBox(shape: ShapeHandle, options?: BoundingBoxOptions): BoundingBox;
    /** @deprecated Pass `{ useTriangulation }` instead. */
    getBoundingBox(shape: ShapeHandle, useTriangulation: boolean): BoundingBox;
    /**
     * Volume of a solid (or the signed volume a closed shell encloses).
     *
     * Planar and other elementary faces are integrated exactly; BSpline,
     * Bezier, swept and offset faces, and faces trimmed by BSpline curves,
     * adaptively to a relative error near 1e-7. {@link OcctKernel.getSurfaceArea},
     * {@link OcctKernel.getCenterOfMass} and {@link OcctKernel.getInertia}
     * integrate the same way.
     */
    getVolume(shape: ShapeHandle): number;
    getSurfaceArea(shape: ShapeHandle): number;
    getLength(shape: ShapeHandle): number;
    getCenterOfMass(shape: ShapeHandle): Vec3;
    /**
     * Matrix of inertia about the center of mass, as a row-major 3×3 array
     * (length 9). Symmetric: `[1]==[3]`, `[2]==[6]`, `[5]==[7]`.
     */
    getInertia(shape: ShapeHandle): number[];
    /** True if `point` lies inside (or on the boundary of) a solid. */
    containsPoint(shape: ShapeHandle, point: Vec3, tolerance?: number): boolean;
    /**
     * Where each ray first crosses a shape's faces, within `tolerance`, or
     * `null` where it crosses none. One face intersector is loaded for all the
     * rays, so many rays cost one set-up rather than one section of the shape
     * by a line edge each. A hit names its face by position among the shape's
     * faces, as {@link subShapesIndexed} counts them.
     */
    castRays(shape: ShapeHandle, rays: readonly Ray[], tolerance?: number): (RayHit | null)[];
    /**
     * Surface (area-weighted) center of mass for a face. Equivalent to
     * `BRepGProp::SurfaceProperties(face, props).CentreOfMass()`.
     *
     * Use this for face fingerprinting and finder predicates rather than a
     * tessellation-based centroid — for non-planar faces (cylinders, holed
     * planes) the two diverge.
     */
    getSurfaceCenterOfMass(face: ShapeHandle): Vec3;
    getLinearCenterOfMass(shape: ShapeHandle): Vec3;
    /**
     * The curvature of a face's surface at the parameters `(u, v)`, for
     * example the middle of {@link OcctKernel.uvBounds}. The signs follow the
     * normal of the surface: a sphere of radius r gives -1/r for both
     * principal curvatures.
     *
     * @throws OcctError if the curvature is not defined at `(u, v)`, as at
     *     the pole of a sphere.
     */
    surfaceCurvature(face: ShapeHandle, u: number, v: number): CurvatureData;
    vertexPosition(vertex: ShapeHandle): Vec3;
    surfaceType(face: ShapeHandle): SurfaceKind;
    /** Read the exact parameters of a face's surface. See {@link SurfaceData}. */
    surfaceData(face: ShapeHandle): SurfaceData;
    surfaceNormal(face: ShapeHandle, u: number, v: number): Vec3;
    pointOnSurface(face: ShapeHandle, u: number, v: number): Vec3;
    outerWire(face: ShapeHandle): ShapeHandle;
    /**
     * Reverse a surface's U parametric direction (OCCT `Geom_Surface::UReverse`),
     * returning a new face proxy whose surface is the U-reversed original.
     * `pointOnSurface(result, u, v)` then evaluates the original surface at
     * `origSurface.UReversedParameter(u)` — for a full-period cylinder that is
     * `uFirst + uLast - u`.
     */
    reverseSurfaceU(face: ShapeHandle): ShapeHandle;
    uvBounds(face: ShapeHandle): UVBounds;
    /** Project a 3D point onto a face, returning [u, v]. */
    uvFromPoint(face: ShapeHandle, point: Vec3): {
        u: number;
        v: number;
    };
    /**
     * Extract cylinder data from a cylindrical face.
     *
     * Returns `null` when the face's underlying surface is not a cylinder,
     * otherwise `{ radius, isDirect }` where `isDirect` mirrors
     * `gp_Cylinder::Direct()` (i.e. whether U and V form a right-handed pair).
     */
    getFaceCylinderData(face: ShapeHandle): {
        radius: number;
        isDirect: boolean;
    } | null;
    /** Project a 3D point onto a face, returning the closest point as Vec3. */
    projectPointOnFace(face: ShapeHandle, point: Vec3): Vec3;
    /**
     * Classify a UV point relative to a face boundary. With `tolerance`, the point
     * is also `"on"` when the surface at (`u`, `v`) is at most `tolerance` from an
     * edge of the face. This is a length in space, on each type of surface. The
     * seam of a closed surface is one of its edges, so a point near it is `"on"`.
     * @throws OcctError if `tolerance` is negative or not finite
     */
    classifyPointOnFace(face: ShapeHandle, u: number, v: number, tolerance?: number): PointClassification;
    /**
     * Classify a point relative to a shape's solid interior
     * (BRepClass3d_SolidClassifier): `"in"`, `"on"` (boundary within
     * `tolerance`) or `"out"`.
     */
    classifyPoint(shape: ShapeHandle, point: Vec3, tolerance: number): PointClassification;
    /** Create a BSpline surface from a grid of control points. */
    bsplineSurface(controlPoints: Vec3[], rows: number, cols: number): ShapeHandle;
    /**
     * A face over a whole B-spline surface given exactly by its poles and
     * knots (rational when `weights` is given), where {@link bsplineSurface}
     * approximates a grid of points. `poles[i][j]` is the `i`-th pole along u
     * and the `j`-th along v.
     */
    nurbsSurface(data: NurbsSurfaceInput): ShapeHandle;
    curveType(edge: ShapeHandle): CurveKind;
    curvePointAtParam(edge: ShapeHandle, param: number): Vec3;
    curveTangent(edge: ShapeHandle, param: number): Vec3;
    /** Returns [firstParam, lastParam]. */
    curveParameters(edge: ShapeHandle): {
        first: number;
        last: number;
    };
    curveIsClosed(edge: ShapeHandle): boolean;
    curveIsPeriodic(edge: ShapeHandle): boolean;
    curveLength(edge: ShapeHandle): number;
    interpolatePoints(points: Vec3[], periodic?: boolean): ShapeHandle;
    /**
     * Interpolate a cubic B-spline through the points with clamped start/end
     * tangent directions.
     */
    interpolatePointsWithTangents(points: Vec3[], startTangent: Vec3, endTangent: Vec3): ShapeHandle;
    /**
     * Closest point on an edge to `point`, with the curve tangent and parameter there. The closest
     * point can be an end of the edge.
     */
    projectPointOnEdge(edge: ShapeHandle, point: Vec3): {
        point: Vec3;
        tangent: Vec3;
        parameter: number;
    };
    /**
     * Create a B-spline edge near `points`. Pass a number to set the tolerance
     * alone. When no curve in the degree range is near enough to the points, the
     * result is a cubic through each point, so the degree can be 3 outside the
     * range, or 1 for two points. A curve that swings between the points also
     * gives a cubic. On a gap that is much longer than the one next to it, this
     * cubic stays near the straight line. A point that repeats the point before
     * it counts once.
     * @throws OcctError if a degree or a weight is out of range, or if a curve
     *     with `smoothing` swings between the points
     */
    approximatePoints(points: Vec3[], options?: number | ApproximatePointsOptions): ShapeHandle;
    getNurbsCurveData(edge: ShapeHandle): NurbsCurveData;
    /** Read the exact parameters of an edge's curve. See {@link CurveData}. */
    curveData(edge: ShapeHandle): CurveData;
    curveDegreeElevate(edge: ShapeHandle, elevateBy: number): ShapeHandle;
    curveKnotInsert(edge: ShapeHandle, knot: number, times: number): ShapeHandle;
    curveKnotRemove(edge: ShapeHandle, knot: number, tolerance: number): ShapeHandle;
    curveSplit(edge: ShapeHandle, param: number): [ShapeHandle, ShapeHandle];
    /**
     * Set the multiplicity of one interior knot. A higher multiplicity keeps the
     * curve shape. A lower one (0 removes the knot) is applied only when the
     * curve shape stays the same; otherwise the call throws. The result keeps
     * the input edge's parameter range and orientation.
     * @param edge - the bspline or bezier edge to modify.
     * @param knotIndex - 1-based knot index. On a non-periodic curve it must name an interior knot.
     * @param multiplicity - target multiplicity, 0 to the curve degree.
     * @throws OcctError if the edge is not a BSpline or Bezier, knotIndex is out of range or names an end knot,
     *   multiplicity is out of range, or lowering it would change the curve shape.
     */
    curveKnotSetMultiplicity(edge: ShapeHandle, knotIndex: number, multiplicity: number): ShapeHandle;
    /**
     * Reduce the degree of a bspline to `targetDegree` using approximation.
     * The result is an approximation: its deviation from the original curve
     * stays within `tolerance`, or the call throws. Segments meet with C0
     * continuity only. Only the input edge's parameter range is approximated,
     * and the result keeps the edge's orientation.
     * @param edge - the bspline or bezier edge to reduce.
     * @param targetDegree - target degree (must be >= 1 and < current degree).
     * @param tolerance - maximum allowed deviation from the original curve (positive, finite).
     * @throws OcctError if the edge is not a BSpline or Bezier, targetDegree or tolerance is invalid,
     *   or the approximation fails.
     */
    curveDegreeReduce(edge: ShapeHandle, targetDegree: number, tolerance: number): ShapeHandle;
    liftCurve2dToPlane(points2d: Array<{
        x: number;
        y: number;
    }>, planeOrigin: Vec3, planeZ: Vec3, planeX: Vec3): ShapeHandle;
    /**
     * Hidden-line removal (HLRBRep) of `shape` as seen by a camera on the
     * `viewDirection` side of `viewOrigin`: `viewDirection` is the view-plane
     * normal pointing from the scene toward the viewer, `xAxis` is screen-right
     * (OCCT picks one when omitted). The returned edges lie in that plane, with
     * x along `xAxis`, y along `viewDirection × xAxis` and z = 0. Edges the
     * shape occludes from that camera land in the `hidden*` compounds.
     * @throws OcctError */
    projectEdges(shape: ShapeHandle, viewOrigin: Vec3, viewDirection: Vec3, xAxis?: Vec3): ProjectionData;
    /**
     * Render a single named view of a shape to a standalone SVG string via
     * hidden-line removal. Visible edges are solid, hidden edges dashed.
     */
    toSVG(shape: ShapeHandle, view?: ViewName, options?: SvgViewOptions): string;
    /**
     * Render a multiview grid (default Front / Top / Right / Iso) of a shape to
     * a single SVG string, with per-view gnomons and an overall size annotation.
     * Aimed at giving an automated agent a readable picture of the geometry.
     */
    toMultiviewSVG(shape: ShapeHandle, options?: MultiviewSvgOptions): string;
    /**
     * The same drawing as {@link toSVG}, rasterised to PNG bytes. Async
     * because the encoder compresses through the platform's
     * CompressionStream.
     */
    toPNG(shape: ShapeHandle, view?: ViewName, options?: PngViewOptions): Promise<Uint8Array>;
    /**
     * The same drawing as {@link toMultiviewSVG}, rasterised to PNG bytes.
     * For consumers that cannot render SVG -- image viewers, READMEs, and
     * vision models that take raster input only.
     */
    toMultiviewPNG(shape: ShapeHandle, options?: MultiviewPngOptions): Promise<Uint8Array>;
    /**
     * Thicken a face/shell into a solid, or grow a solid uniformly (a negative
     * thickness shrinks it). A compound around one shape thickens as that
     * shape. Throws if the result holds no shape. On a solid, it throws under
     * the same conditions as {@link OcctKernel.offset}, with a negative
     * thickness as the inward offset.
     *
     * @param tolerance - OCCT precision for the offset reconstruction. Use
     *     `1e-6` for precise thickening (matches brepjs default); `1e-3` is a
     *     coarser legacy value.
     */
    thicken(shape: ShapeHandle, thickness: number, tolerance: number): ShapeHandle;
    /**
     * Remove complete features such as holes, bosses, chamfers, or fillets and
     * heal the surrounding faces. Arbitrary isolated faces are not guaranteed
     * to be removable.
     *
     * @param tolerance - Additional fuzzy tolerance used while reconstructing
     *     the surrounding geometry. Pass `0` to use OCCT's defaults.
     */
    defeature(shape: ShapeHandle, faces: ShapeHandle[], tolerance: number): ShapeHandle;
    reverseShape(shape: ShapeHandle): ShapeHandle;
    simplify(shape: ShapeHandle): ShapeHandle;
    filletVariable(solid: ShapeHandle, edge: ShapeHandle, startRadius: number, endRadius: number): ShapeHandle;
    /**
     * Offset a 2D wire. An inward offset that is larger than the contour can
     * hold gives an empty compound, with no wire in it.
     */
    offsetWire2D(wire: ShapeHandle, offset: number, joinType?: JoinType): ShapeHandle;
    /** {@link OcctKernel.extrude}, reporting each profile edge's wall and the two caps. */
    extrudeWithHistory(shape: ShapeHandle, dx: number, dy: number, dz: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /**
     * {@link OcctKernel.revolve}, reporting each profile edge's face and the two
     * caps. A full revolve has no caps.
     */
    revolveWithHistory(shape: ShapeHandle, axis: {
        point: Vec3;
        direction: Vec3;
    }, angleRad: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /**
     * {@link OcctKernel.pipe}, reporting each profile edge's faces, the two caps
     * of a face profile on an open spine, and in `spineGenerated` the face for
     * each spine edge and profile edge.
     */
    pipeWithHistory(profile: ShapeHandle, spine: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /**
     * {@link OcctKernel.sweepFull}, reporting each profile edge's faces, the two
     * caps, and in `spineGenerated` the faces for each spine edge and profile
     * edge. The options cover every other sweep too: mind that
     * {@link OcctKernel.sweepPipeShell} defaults to a round-corner transition,
     * where these default to {@link TransitionMode.Transformed}.
     */
    sweepWithHistory(profile: ShapeHandle, spine: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number, options?: SweepFullOptions): EvolutionData;
    /**
     * {@link OcctKernel.loft}, reporting the faces of every section's edges and
     * the two caps. `vertices` starts or ends the loft at a point, as
     * {@link OcctKernel.loftWithVertices} does.
     */
    loftWithHistory(wires: ShapeHandle[], isSolid: boolean, ruled: boolean, inputFaceHashes: number[], hashUpperBound: number, vertices?: {
        start?: ShapeHandle;
        end?: ShapeHandle;
    }): EvolutionData;
    /** {@link OcctKernel.unifySameDomain}, reporting the merged face or edge each input became. */
    unifySameDomainWithHistory(shape: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /** {@link OcctKernel.transform}, reporting history as the other transforms do. */
    transformWithHistory(shape: ShapeHandle, matrix: number[], inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    translateWithHistory(shape: ShapeHandle, dx: number, dy: number, dz: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    fuseWithHistory(a: ShapeHandle, b: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    cutWithHistory(a: ShapeHandle, b: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /** {@link OcctKernel.fillet} with face history. `radius` works as it does there. */
    filletWithHistory(solid: ShapeHandle, edges: ShapeHandle[], radius: FilletRadius | readonly FilletRadius[], inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    rotateWithHistory(shape: ShapeHandle, axis: {
        point: Vec3;
        direction: Vec3;
    }, angleRad: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    mirrorWithHistory(shape: ShapeHandle, point: Vec3, normal: Vec3, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    scaleWithHistory(shape: ShapeHandle, center: Vec3, factor: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    intersectWithHistory(a: ShapeHandle, b: ShapeHandle, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /** {@link OcctKernel.chamfer} with face history. `distance` works as it does there. */
    chamferWithHistory(solid: ShapeHandle, edges: ShapeHandle[], distance: ChamferDistance | readonly ChamferDistance[], inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /**
     * {@link OcctKernel.chamferDistAngle} with face history. `distance`,
     * `angleDeg` and `referenceFaces` work as they do there.
     */
    chamferDistAngleWithHistory(solid: ShapeHandle, edges: ShapeHandle[], distance: number | readonly number[], angleDeg: number | readonly number[], inputFaceHashes: number[], hashUpperBound: number, referenceFaces?: readonly ShapeHandle[]): EvolutionData;
    /** {@link OcctKernel.draft} with face history. */
    draftWithHistory(shape: ShapeHandle, faces: ShapeHandle | readonly ShapeHandle[], angleRad: number | readonly number[], direction: Vec3, inputFaceHashes: number[], hashUpperBound: number, neutralPlane?: NeutralPlane): EvolutionData;
    /**
     * {@link OcctKernel.shell} with face history. `joinType` behaves as it does there.
     * An outward shell that OCCT cannot build throws, because the fallback has no history.
     */
    shellWithHistory(solid: ShapeHandle, faces: ShapeHandle[], thickness: number, tolerance: number, inputFaceHashes: number[], hashUpperBound: number, joinType?: JoinType.Arc | JoinType.Intersection): EvolutionData;
    /** {@link OcctKernel.offset} with face history. `joinType` behaves as it does there. */
    offsetWithHistory(solid: ShapeHandle, distance: number, tolerance: number, inputFaceHashes: number[], hashUpperBound: number, joinType?: JoinType.Arc | JoinType.Intersection): EvolutionData;
    /**
     * {@link OcctKernel.offsetFaces} with face history. Each face of the solid
     * is reported as generating its face of the result, as
     * {@link OcctKernel.offsetWithHistory} reports it. When no face moves, the
     * history is empty.
     */
    offsetFacesWithHistory(solid: ShapeHandle, faces: ShapeHandle | readonly ShapeHandle[], distance: number | readonly number[], tolerance: number, inputFaceHashes: number[], hashUpperBound: number, options?: OffsetFacesOptions): EvolutionData;
    /**
     * {@link OcctKernel.stretch} with face history. Each face of the shape is
     * reported as modified into one face of the result. When `distance` is 0,
     * the history is empty.
     */
    stretchWithHistory(shape: ShapeHandle, origin: Vec3, normal: Vec3, distance: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    /**
     * {@link OcctKernel.stretchFace} with face history. Each face of the shape
     * is reported as modified into one face of the result. When `distance` is
     * 0, the history is empty.
     */
    stretchFaceWithHistory(shape: ShapeHandle, face: ShapeHandle, distance: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    thickenWithHistory(shape: ShapeHandle, thickness: number, tolerance: number, inputFaceHashes: number[], hashUpperBound: number): EvolutionData;
    buildExtrusionLaw(profile: string, length: number, endFactor: number): ShapeHandle;
    trimLaw(law: ShapeHandle, first: number, last: number): ShapeHandle;
    sweepWithLaw(profile: ShapeHandle, spine: ShapeHandle, law: ShapeHandle): ShapeHandle;
    fixShape(shape: ShapeHandle): ShapeHandle;
    unifySameDomain(shape: ShapeHandle): ShapeHandle;
    /**
     * {@link OcctKernel.unifySameDomain} within the given tolerances: faces whose
     * surfaces agree within `linear` (model units) and `angular` (radians) merge,
     * as the facets of a mesh with rounded coordinates do. Zero keeps the default.
     */
    unifySameDomainWithin(shape: ShapeHandle, linear: number, angular: number): ShapeHandle;
    isValid(shape: ShapeHandle): boolean;
    healSolid(shape: ShapeHandle, tolerance?: number): ShapeHandle;
    healFace(shape: ShapeHandle, tolerance?: number): ShapeHandle;
    healWire(shape: ShapeHandle, tolerance?: number): ShapeHandle;
    fixFaceOrientations(shape: ShapeHandle): ShapeHandle;
    removeDegenerateEdges(shape: ShapeHandle): ShapeHandle;
    buildCurves3d(wire: ShapeHandle): void;
    fixWireOnFace(wire: ShapeHandle, face: ShapeHandle, tolerance?: number): ShapeHandle;
    /** Create a new empty XCAF document. */
    createXCAFDocument(): XCAFDocumentImpl;
    /**
     * Import a STEP file into a new XCAF document.
     * Preserves colors, names, and assembly structure from the STEP file.
     */
    importXCAFFromSTEP(stepData: string): XCAFDocumentImpl;
    release(shape: ShapeHandle): void;
    releaseAll(): void;
    /**
     * Mark the current arena high-water point. Every handle produced after this
     * call can be reclaimed in one step with {@link releaseSince}. Pair the two
     * around a logical operation to bulk-free intermediates instead of tracking
     * each id for individual {@link release}.
     */
    checkpoint(): number;
    /**
     * Release every handle allocated at or after `mark` (a value from a prior
     * {@link checkpoint}). Handles the caller wants to keep must be produced
     * before the checkpoint, or copied out; ids created after the mark become
     * invalid once this returns.
     */
    releaseSince(mark: number): void;
    get shapeCount(): number;
    /** Return a human-readable summary of a shape for debugging. */
    describe(shape: ShapeHandle): string;
    [Symbol.dispose](): void;
    /**
     * Return the underlying Emscripten module. Intended for integrators who
     * need to hand the raw module to a third-party adapter (e.g.
     * `brepjs.OcctWasmAdapter`) without bypassing {@link OcctKernel.init}.
     *
     * The module is owned by this `OcctKernel` instance — disposing the
     * kernel does not invalidate the module reference, but the raw kernel
     * obtained via {@link getRawKernel} *will* be deleted.
     */
    getRawModule(): OcctWasmModule;
    /**
     * Return the underlying raw Embind kernel. Intended for integrators who
     * need to hand the raw kernel to a third-party adapter (e.g.
     * `brepjs.OcctWasmAdapter`).
     *
     * Lifecycle: the raw kernel is owned by this `OcctKernel`. Calling
     * `kernel[Symbol.dispose]()` (or letting the FinalizationRegistry collect
     * the wrapper) will `releaseAll()` and `delete()` the raw kernel — so the
     * adapter must not outlive the `OcctKernel` it was constructed from.
     * Do not call `delete()` or `releaseAll()` on the raw kernel directly.
     */
    getRawKernel(): OcctRawKernel;
}
//# sourceMappingURL=index.d.ts.map