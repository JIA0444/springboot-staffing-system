package com.attendance.mapper;

import com.attendance.entity.Attendance;
import com.attendance.vo.AttendanceVO;
import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface AttendanceMapper extends BaseMapper<Attendance> {
    List<AttendanceVO> listAttendanceWithEmp();
    IPage<AttendanceVO> pageAttendanceWithEmp(Page<AttendanceVO> page);
}